package com.readynestcorp.worksphere.dto;

import com.readynestcorp.entity.Project;
import com.readynestcorp.entity.ProjectStatus;
import com.readynestcorp.entity.Role;
import com.readynestcorp.entity.User;
import com.readynestcorp.worksphere.entity.WsKudos;
import com.readynestcorp.worksphere.entity.WsTask;
import com.readynestcorp.worksphere.entity.WsTaskPriority;
import com.readynestcorp.worksphere.entity.WsTaskStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

public final class WorkSphereDtos {

    private WorkSphereDtos() {}

    public record WsTaskRequest(
            @NotBlank @Size(max = 150) String title,
            @Size(max = 1000) String description,
            WsTaskStatus status,
            WsTaskPriority priority,
            LocalDate dueDate,
            @NotNull Long projectId,
            Long assignedToId
    ) {}

    public record WsTaskStatusRequest(
            @NotNull WsTaskStatus status
    ) {}

    public record WsTaskResponse(
            Long id,
            String title,
            String description,
            WsTaskStatus status,
            WsTaskPriority priority,
            LocalDate dueDate,
            LocalDate completedAt,
            Long projectId,
            String projectName,
            Long teamId,
            Long assignedToId,
            String assignedToName
    ) {
        public static WsTaskResponse from(WsTask task) {
            return new WsTaskResponse(
                    task.getId(),
                    task.getTitle(),
                    task.getDescription(),
                    task.getStatus(),
                    task.getPriority(),
                    task.getDueDate(),
                    task.getCompletedAt(),
                    task.getProject().getId(),
                    task.getProject().getName(),
                    task.getProject().getTeam().getId(),
                    task.getAssignedTo() != null ? task.getAssignedTo().getId() : null,
                    task.getAssignedTo() != null ? task.getAssignedTo().getFullName() : null
            );
        }
    }

    public record WsTaskHistoryResponse(
            List<WsTaskResponse> content,
            int page,
            int size,
            long totalElements,
            int totalPages,
            long completed,
            long onTime,
            long late
    ) {}

    public record WsKudosRequest(
            @NotNull Long taskId,
            @NotBlank @Size(max = 200) String message
    ) {}

    public record WsKudosResponse(
            Long id,
            Long taskId,
            String taskTitle,
            String projectName,
            Long senderId,
            String senderName,
            Long recipientId,
            String recipientName,
            String message,
            Instant createdAt
    ) {
        public static WsKudosResponse from(WsKudos k) {
            return new WsKudosResponse(
                    k.getId(),
                    k.getTask().getId(),
                    k.getTask().getTitle(),
                    k.getTask().getProject().getName(),
                    k.getSender().getId(),
                    k.getSender().getFullName(),
                    k.getRecipient().getId(),
                    k.getRecipient().getFullName(),
                    k.getMessage(),
                    k.getCreatedAt()
            );
        }
    }

    public record WsProjectProgressResponse(
            Long id,
            String name,
            String description,
            ProjectStatus status,
            Long teamId,
            String teamName,
            Long managerId,
            String managerName,
            LocalDate dueDate,
            long totalTasks,
            long completedTasks
    ) {
        public static WsProjectProgressResponse from(Project p, long totalTasks, long completedTasks) {
            User manager = p.getTeam().getManager();
            return new WsProjectProgressResponse(
                    p.getId(),
                    p.getName(),
                    p.getDescription(),
                    p.getStatus(),
                    p.getTeam().getId(),
                    p.getTeam().getName(),
                    manager != null ? manager.getId() : null,
                    manager != null ? manager.getFullName() : "Unassigned",
                    p.getDeadline(),
                    totalTasks,
                    completedTasks
            );
        }
    }

    public record WsDashboardSummaryResponse(
            long totalUsers,
            long activeUsers,
            long totalTeams,
            long totalProjects,
            long openTasks,
            long completedTasks,
            long myTasks,
            long dueSoonTasks,
            Map<String, Long> tasksByStatus,
            Map<String, Long> tasksByPriority,
            List<WsProjectProgressResponse> projectProgress
    ) {}

    public record WsAssigneeWorkloadResponse(
            Long id,
            String name,
            String email,
            Role role,
            boolean active,
            long openTasks,
            long overdueTasks,
            long completedTasks
    ) {}

    public record WsMemberSummary(
            Long id,
            String name,
            String email,
            Role role,
            boolean active
    ) {
        public static WsMemberSummary from(User u) {
            return new WsMemberSummary(u.getId(), u.getFullName(), u.getEmail(), u.getRole(), u.isActive());
        }
    }
}

