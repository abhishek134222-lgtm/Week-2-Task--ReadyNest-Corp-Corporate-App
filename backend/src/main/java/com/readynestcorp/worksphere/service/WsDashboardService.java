package com.readynestcorp.worksphere.service;

import com.readynestcorp.entity.Project;
import com.readynestcorp.entity.Role;
import com.readynestcorp.entity.Team;
import com.readynestcorp.entity.User;
import com.readynestcorp.repository.ProjectRepository;
import com.readynestcorp.repository.TeamRepository;
import com.readynestcorp.repository.UserRepository;
import com.readynestcorp.worksphere.dto.WorkSphereDtos.WsAssigneeWorkloadResponse;
import com.readynestcorp.worksphere.dto.WorkSphereDtos.WsDashboardSummaryResponse;
import com.readynestcorp.worksphere.dto.WorkSphereDtos.WsMemberSummary;
import com.readynestcorp.worksphere.dto.WorkSphereDtos.WsProjectProgressResponse;
import com.readynestcorp.worksphere.entity.WsTask;
import com.readynestcorp.worksphere.entity.WsTaskPriority;
import com.readynestcorp.worksphere.entity.WsTaskStatus;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.*;

@Service
public class WsDashboardService {

    private static final ZoneId IST = ZoneId.of("Asia/Kolkata");

    private final UserRepository userRepository;
    private final TeamRepository teamRepository;
    private final ProjectRepository projectRepository;
    private final WsTaskService taskService;

    public WsDashboardService(
            UserRepository userRepository,
            TeamRepository teamRepository,
            ProjectRepository projectRepository,
            WsTaskService taskService
    ) {
        this.userRepository = userRepository;
        this.teamRepository = teamRepository;
        this.projectRepository = projectRepository;
        this.taskService = taskService;
    }

    @Transactional(readOnly = true)
    public WsDashboardSummaryResponse getSummary(User actor) {
        long totalUsers = userRepository.count();
        long activeUsers = userRepository.findAll().stream().filter(User::isActive).count();
        long totalTeams = actor.getRole() == Role.ADMIN
                ? teamRepository.count()
                : teamRepository.findByManagerIdOrMemberId(actor.getId()).size();

        List<Project> projects = actor.getRole() == Role.ADMIN
                ? projectRepository.findAllByOrderByCreatedAtDesc()
                : projectRepository.findAccessibleByUser(actor.getId());

        List<WsTask> tasks = taskService.findScopedTasks(actor, null);

        Map<Long, long[]> projectCounts = new HashMap<>();
        for (WsTask t : tasks) {
            long[] counts = projectCounts.computeIfAbsent(t.getProject().getId(), k -> new long[2]);
            counts[0]++;
            if (t.getStatus() == WsTaskStatus.DONE) {
                counts[1]++;
            }
        }

        List<WsProjectProgressResponse> progressList = projects.stream()
                .map(p -> {
                    long[] counts = projectCounts.getOrDefault(p.getId(), new long[2]);
                    return WsProjectProgressResponse.from(p, counts[0], counts[1]);
                })
                .toList();

        long completedTasks = tasks.stream().filter(t -> t.getStatus() == WsTaskStatus.DONE).count();
        long openTasks = tasks.size() - completedTasks;

        LocalDate today = LocalDate.now(IST);
        LocalDate dueSoonLimit = today.plusDays(7);
        long dueSoonTasks = tasks.stream()
                .filter(t -> t.getStatus() != WsTaskStatus.DONE)
                .filter(t -> t.getDueDate() != null && !t.getDueDate().isAfter(dueSoonLimit))
                .count();

        Map<String, Long> byStatus = new LinkedHashMap<>();
        for (WsTaskStatus status : WsTaskStatus.values()) {
            byStatus.put(status.name(), tasks.stream().filter(t -> t.getStatus() == status).count());
        }

        Map<String, Long> byPriority = new LinkedHashMap<>();
        for (WsTaskPriority priority : WsTaskPriority.values()) {
            byPriority.put(priority.name(), tasks.stream().filter(t -> t.getPriority() == priority).count());
        }

        return new WsDashboardSummaryResponse(
                totalUsers,
                activeUsers,
                totalTeams,
                projects.size(),
                openTasks,
                completedTasks,
                tasks.size(),
                dueSoonTasks,
                byStatus,
                byPriority,
                progressList
        );
    }

    @Transactional(readOnly = true)
    public List<WsAssigneeWorkloadResponse> getWorkload(User actor) {
        if (actor.getRole() == Role.EMPLOYEE) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Employees cannot view team workload");
        }

        Map<Long, User> userMap = new LinkedHashMap<>();
        List<Team> teams = actor.getRole() == Role.ADMIN
                ? teamRepository.findAll()
                : teamRepository.findByManagerIdOrMemberId(actor.getId()).stream()
                        .filter(t -> t.getManager() != null && t.getManager().getId().equals(actor.getId()))
                        .toList();

        for (Team team : teams) {
            if (team.getManager() != null) {
                userMap.putIfAbsent(team.getManager().getId(), team.getManager());
            }
            for (User m : team.getMembers()) {
                userMap.putIfAbsent(m.getId(), m);
            }
        }

        List<WsTask> tasks = taskService.findScopedTasks(actor, null);
        LocalDate today = LocalDate.now(IST);

        Map<Long, long[]> stats = new HashMap<>(); // [open, overdue, completed]
        for (WsTask t : tasks) {
            if (t.getAssignedTo() == null) continue;
            User u = t.getAssignedTo();
            userMap.putIfAbsent(u.getId(), u);
            long[] arr = stats.computeIfAbsent(u.getId(), k -> new long[3]);
            if (t.getStatus() == WsTaskStatus.DONE) {
                arr[2]++;
            } else {
                arr[0]++;
                if (t.getDueDate() != null && t.getDueDate().isBefore(today)) {
                    arr[1]++;
                }
            }
        }

        return userMap.values().stream()
                .map(u -> {
                    long[] arr = stats.getOrDefault(u.getId(), new long[3]);
                    return new WsAssigneeWorkloadResponse(
                            u.getId(),
                            u.getFullName(),
                            u.getEmail(),
                            u.getRole(),
                            u.isActive(),
                            arr[0],
                            arr[1],
                            arr[2]
                    );
                })
                .sorted(Comparator.comparingLong(WsAssigneeWorkloadResponse::openTasks).reversed()
                        .thenComparing(WsAssigneeWorkloadResponse::name))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<WsMemberSummary> getAssignees(User actor) {
        if (actor.getRole() == Role.EMPLOYEE) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Employees cannot list assignees");
        }
        if (actor.getRole() == Role.ADMIN) {
            return userRepository.findAllByOrderByCreatedAtDesc().stream()
                    .filter(User::isActive)
                    .map(WsMemberSummary::from)
                    .toList();
        }
        Map<Long, User> scoped = new LinkedHashMap<>();
        List<Team> managed = teamRepository.findByManagerIdOrMemberId(actor.getId()).stream()
                .filter(t -> t.getManager() != null && t.getManager().getId().equals(actor.getId()))
                .toList();
        for (Team t : managed) {
            if (t.getManager() != null && t.getManager().isActive()) {
                scoped.putIfAbsent(t.getManager().getId(), t.getManager());
            }
            for (User m : t.getMembers()) {
                if (m.isActive()) {
                    scoped.putIfAbsent(m.getId(), m);
                }
            }
        }
        return scoped.values().stream().map(WsMemberSummary::from).toList();
    }

    @Transactional(readOnly = true)
    public List<WsMemberSummary> getProjectMembers(Long projectId, User actor) {
        Project project = projectRepository.findById(projectId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Project not found"));
        Team team = project.getTeam();
        boolean isAdmin = actor.getRole() == Role.ADMIN;
        boolean isManager = team.getManager() != null && team.getManager().getId().equals(actor.getId());
        boolean isMember = team.getMembers().stream().anyMatch(m -> m.getId().equals(actor.getId()));
        if (!isAdmin && !isManager && !isMember) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not have access to this project's team");
        }
        Map<Long, User> members = new LinkedHashMap<>();
        if (team.getManager() != null) {
            members.put(team.getManager().getId(), team.getManager());
        }
        for (User m : team.getMembers()) {
            members.putIfAbsent(m.getId(), m);
        }
        return members.values().stream().map(WsMemberSummary::from).toList();
    }
}

