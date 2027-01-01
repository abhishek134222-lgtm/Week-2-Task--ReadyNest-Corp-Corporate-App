package com.readynestcorp.worksphere.service;

import com.readynestcorp.entity.Project;
import com.readynestcorp.entity.Role;
import com.readynestcorp.entity.Team;
import com.readynestcorp.entity.User;
import com.readynestcorp.repository.ProjectRepository;
import com.readynestcorp.repository.UserRepository;
import com.readynestcorp.worksphere.dto.WorkSphereDtos.WsTaskHistoryResponse;
import com.readynestcorp.worksphere.dto.WorkSphereDtos.WsTaskRequest;
import com.readynestcorp.worksphere.dto.WorkSphereDtos.WsTaskResponse;
import com.readynestcorp.worksphere.entity.WsTask;
import com.readynestcorp.worksphere.entity.WsTaskPriority;
import com.readynestcorp.worksphere.entity.WsTaskStatus;
import com.readynestcorp.worksphere.repository.WsKudosRepository;
import com.readynestcorp.worksphere.repository.WsTaskRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;

@Service
public class WsTaskService {

    private static final ZoneId IST = ZoneId.of("Asia/Kolkata");

    private final WsTaskRepository taskRepository;
    private final WsKudosRepository kudosRepository;
    private final ProjectRepository projectRepository;
    private final UserRepository userRepository;

    public WsTaskService(
            WsTaskRepository taskRepository,
            WsKudosRepository kudosRepository,
            ProjectRepository projectRepository,
            UserRepository userRepository
    ) {
        this.taskRepository = taskRepository;
        this.kudosRepository = kudosRepository;
        this.projectRepository = projectRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public List<WsTaskResponse> listForUser(User actor, Long projectId) {
        return findScopedTasks(actor, projectId).stream()
                .map(WsTaskResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<WsTask> findScopedTasks(User actor, Long projectId) {
        List<WsTask> tasks = switch (actor.getRole()) {
            case ADMIN -> projectId != null
                    ? taskRepository.findByProject_IdOrderByIdAsc(projectId)
                    : taskRepository.findAllByOrderByIdAsc();
            case MANAGER -> taskRepository.findByProject_Team_Manager_IdOrderByDueDateAscIdAsc(actor.getId())
                    .stream()
                    .filter(t -> projectId == null || t.getProject().getId().equals(projectId))
                    .toList();
            case EMPLOYEE -> taskRepository.findByAssignedTo_IdOrderByDueDateAscIdAsc(actor.getId())
                    .stream()
                    .filter(t -> projectId == null || t.getProject().getId().equals(projectId))
                    .toList();
        };
        return tasks;
    }

    @Transactional(readOnly = true)
    public WsTaskHistoryResponse findHistoryForUser(
            User actor,
            int page,
            int size,
            String search,
            Long projectId,
            Long assigneeId,
            LocalDate from,
            LocalDate to
    ) {
        if (page < 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Query parameter 'page' must be >= 0");
        }
        if (size < 1 || size > 100) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Query parameter 'size' must be between 1 and 100");
        }
        if (from != null && to != null && from.isAfter(to)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "'from' date must not be after 'to' date");
        }

        List<WsTask> scoped = findScopedTasks(actor, null);
        String query = search == null ? "" : search.trim().toLowerCase();

        Comparator<WsTask> newestFirst = Comparator
                .comparing(WsTask::getCompletedAt, Comparator.nullsLast(Comparator.reverseOrder()))
                .thenComparing(WsTask::getId, Comparator.reverseOrder());

        List<WsTask> filtered = scoped.stream()
                .filter(t -> t.getStatus() == WsTaskStatus.DONE)
                .filter(t -> projectId == null || t.getProject().getId().equals(projectId))
                .filter(t -> assigneeId == null
                        || (t.getAssignedTo() != null && t.getAssignedTo().getId().equals(assigneeId)))
                .filter(t -> from == null
                        || (t.getCompletedAt() != null && !t.getCompletedAt().isBefore(from)))
                .filter(t -> to == null
                        || (t.getCompletedAt() != null && !t.getCompletedAt().isAfter(to)))
                .filter(t -> query.isEmpty()
                        || t.getTitle().toLowerCase().contains(query)
                        || (t.getDescription() != null && t.getDescription().toLowerCase().contains(query))
                        || t.getProject().getName().toLowerCase().contains(query)
                        || (t.getAssignedTo() != null && t.getAssignedTo().getFullName().toLowerCase().contains(query)))
                .sorted(newestFirst)
                .toList();

        long completed = filtered.size();
        long late = filtered.stream()
                .filter(t -> t.getDueDate() != null
                        && t.getCompletedAt() != null
                        && t.getCompletedAt().isAfter(t.getDueDate()))
                .count();
        long onTime = filtered.stream()
                .filter(t -> t.getDueDate() != null
                        && t.getCompletedAt() != null
                        && !t.getCompletedAt().isAfter(t.getDueDate()))
                .count();

        int totalPages = completed == 0 ? 0 : (int) Math.ceil((double) completed / size);
        int start = page * size;
        List<WsTaskResponse> content = start >= filtered.size()
                ? List.of()
                : filtered.subList(start, Math.min(start + size, filtered.size()))
                        .stream()
                        .map(WsTaskResponse::from)
                        .toList();

        return new WsTaskHistoryResponse(content, page, size, completed, totalPages, completed, onTime, late);
    }

    @Transactional(readOnly = true)
    public WsTaskResponse getById(Long id, User actor) {
        WsTask task = getEntityById(id);
        verifyTaskReadAccess(task, actor);
        return WsTaskResponse.from(task);
    }

    @Transactional
    public WsTaskResponse create(WsTaskRequest request, User actor) {
        if (actor.getRole() == Role.EMPLOYEE) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Employees cannot create tasks");
        }

        Project project = projectRepository.findById(request.projectId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Project not found"));
        verifyProjectManageAccess(project, actor);

        LocalDate today = LocalDate.now(IST);
        if (request.dueDate() != null && request.dueDate().isBefore(today)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Due date cannot be in the past");
        }

        WsTask task = new WsTask();
        task.setTitle(request.title().trim());
        task.setDescription(trimOrNull(request.description()));
        task.setStatus(WsTaskStatus.TODO);
        task.setPriority(request.priority() != null ? request.priority() : WsTaskPriority.MEDIUM);
        task.setDueDate(request.dueDate());
        task.setProject(project);

        if (request.assignedToId() != null) {
            User assignee = userRepository.findById(request.assignedToId())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Assignee user not found"));
            if (!assignee.isActive()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cannot assign task to an inactive user");
            }
            verifyAssigneeInProjectTeam(project, assignee);
            task.setAssignedTo(assignee);
        }

        return WsTaskResponse.from(taskRepository.save(task));
    }

    @Transactional
    public WsTaskResponse update(Long id, WsTaskRequest request, User actor) {
        WsTask task = getEntityById(id);
        if (actor.getRole() == Role.EMPLOYEE) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Employees can only update task status");
        }
        verifyProjectManageAccess(task.getProject(), actor);

        Long originalProjectId = task.getProject().getId();
        boolean projectChanged = request.projectId() != null && !request.projectId().equals(originalProjectId);
        if (projectChanged) {
            Project project = projectRepository.findById(request.projectId())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Project not found"));
            verifyProjectManageAccess(project, actor);
            task.setProject(project);
        }

        task.setTitle(request.title().trim());
        task.setDescription(trimOrNull(request.description()));

        if (request.status() != null && request.status() != task.getStatus()) {
            if (task.getAssignedTo() == null || !task.getAssignedTo().getId().equals(actor.getId())) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only the assigned user can change a task's status");
            }
            if (!isUserInProjectTeam(task.getProject(), actor)) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You must be a member or manager of the project's team to change task status");
            }
            task.setStatus(request.status());
        }

        if (request.priority() != null) {
            task.setPriority(request.priority());
        }

        if (task.getStatus() == WsTaskStatus.DONE && !Objects.equals(request.dueDate(), task.getDueDate())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Completed tasks cannot change due date. Reopen it first.");
        }

        LocalDate today = LocalDate.now(IST);
        if (request.dueDate() != null
                && !Objects.equals(request.dueDate(), task.getDueDate())
                && request.dueDate().isBefore(today)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Due date cannot be in the past");
        }
        task.setDueDate(request.dueDate());

        Long currentAssigneeId = task.getAssignedTo() != null ? task.getAssignedTo().getId() : null;
        if (task.getStatus() == WsTaskStatus.DONE && !Objects.equals(request.assignedToId(), currentAssigneeId)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Completed tasks cannot be reassigned or unassigned. Reopen it first.");
        }

        if (request.assignedToId() != null) {
            User assignee = userRepository.findById(request.assignedToId())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Assignee user not found"));
            boolean isExistingAssignment = !projectChanged && request.assignedToId().equals(currentAssigneeId);
            if (!isExistingAssignment) {
                if (!assignee.isActive()) {
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cannot assign task to an inactive user");
                }
                verifyAssigneeInProjectTeam(task.getProject(), assignee);
            }
            task.setAssignedTo(assignee);
        } else {
            task.setAssignedTo(null);
        }

        return WsTaskResponse.from(taskRepository.save(task));
    }

    @Transactional
    public WsTaskResponse updateStatus(Long id, WsTaskStatus status, User actor) {
        WsTask task = getEntityById(id);
        if (task.getAssignedTo() == null || !task.getAssignedTo().getId().equals(actor.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only the assigned user can change a task's status");
        }
        if (!isUserInProjectTeam(task.getProject(), actor)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You must be a member or manager of the project's team to change task status");
        }
        task.setStatus(status);
        return WsTaskResponse.from(taskRepository.save(task));
    }

    @Transactional
    public void delete(Long id, User actor) {
        WsTask task = getEntityById(id);
        if (actor.getRole() == Role.EMPLOYEE) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Employees cannot delete tasks");
        }
        verifyProjectManageAccess(task.getProject(), actor);
        if (task.getStatus() == WsTaskStatus.DONE) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Completed tasks cannot be deleted");
        }
        kudosRepository.deleteByTask_Id(id);
        taskRepository.delete(task);
        taskRepository.flush();
    }

    public WsTask getEntityById(Long id) {
        return taskRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Task not found"));
    }

    private void verifyTaskReadAccess(WsTask task, User actor) {
        if (actor.getRole() == Role.ADMIN) return;
        Team team = task.getProject().getTeam();
        if (actor.getRole() == Role.MANAGER
                && team.getManager() != null
                && team.getManager().getId().equals(actor.getId())) {
            return;
        }
        if (actor.getRole() == Role.EMPLOYEE
                && task.getAssignedTo() != null
                && task.getAssignedTo().getId().equals(actor.getId())) {
            return;
        }
        throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not have access to this task");
    }

    private void verifyProjectManageAccess(Project project, User actor) {
        if (actor.getRole() == Role.ADMIN) return;
        Team team = project.getTeam();
        if (actor.getRole() == Role.MANAGER
                && team.getManager() != null
                && team.getManager().getId().equals(actor.getId())) {
            return;
        }
        throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only manage tasks in your own team's projects");
    }

    public boolean isUserInProjectTeam(Project project, User user) {
        Team team = project.getTeam();
        if (team.getManager() != null && team.getManager().getId().equals(user.getId())) {
            return true;
        }
        return team.getMembers().stream().anyMatch(m -> m.getId().equals(user.getId()));
    }

    private void verifyAssigneeInProjectTeam(Project project, User assignee) {
        if (!isUserInProjectTeam(project, assignee)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Assignee must be a member or manager of the project's team");
        }
    }

    private String trimOrNull(String value) {
        if (value == null || value.isBlank()) return null;
        return value.trim();
    }
}

