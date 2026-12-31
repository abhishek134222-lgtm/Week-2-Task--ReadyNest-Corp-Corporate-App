package com.readynestcorp.dto;

import com.readynestcorp.entity.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Set;

public final class CompanyDtos {

    private CompanyDtos() {}

    public record TeamMemberSummary(Long id, String fullName, String email, Role role, String jobTitle) {
        public static TeamMemberSummary from(User u) {
            return new TeamMemberSummary(u.getId(), u.getFullName(), u.getEmail(), u.getRole(), u.getJobTitle());
        }
    }

    public record TeamRequest(
            @NotBlank(message = "Team name is required")
            @Size(min = 2, max = 120)
            String name,
            @Size(max = 500)
            String description,
            Long managerId,
            Set<Long> memberIds
    ) {}

    public record TeamResponse(
            Long id,
            String name,
            String description,
            TeamMemberSummary manager,
            List<TeamMemberSummary> members,
            Instant createdAt
    ) {
        public static TeamResponse from(Team t) {
            return new TeamResponse(
                    t.getId(),
                    t.getName(),
                    t.getDescription(),
                    t.getManager() != null ? TeamMemberSummary.from(t.getManager()) : null,
                    t.getMembers().stream().map(TeamMemberSummary::from).toList(),
                    t.getCreatedAt()
            );
        }
    }

    public record ProjectRequest(
            @NotBlank(message = "Project name is required")
            @Size(min = 2, max = 150)
            String name,
            @Size(max = 800)
            String description,
            ProjectStatus status,
            @NotNull(message = "Team is required")
            Long teamId,
            LocalDate deadline
    ) {}

    public record ProjectResponse(
            Long id,
            String name,
            String description,
            ProjectStatus status,
            Long teamId,
            String teamName,
            LocalDate deadline,
            Instant createdAt
    ) {
        public static ProjectResponse from(Project p) {
            return new ProjectResponse(
                    p.getId(),
                    p.getName(),
                    p.getDescription(),
                    p.getStatus(),
                    p.getTeam().getId(),
                    p.getTeam().getName(),
                    p.getDeadline(),
                    p.getCreatedAt()
            );
        }
    }

    public record AttendanceActionRequest(@Size(max = 300) String notes) {}

    public record AttendanceResponse(
            Long id,
            Long userId,
            String userName,
            String userEmail,
            LocalDate workDate,
            Instant checkInTime,
            Instant checkOutTime,
            String notes
    ) {
        public static AttendanceResponse from(AttendanceRecord a) {
            return new AttendanceResponse(
                    a.getId(),
                    a.getUser().getId(),
                    a.getUser().getFullName(),
                    a.getUser().getEmail(),
                    a.getWorkDate(),
                    a.getCheckInTime(),
                    a.getCheckOutTime(),
                    a.getNotes()
            );
        }
    }

    public record LeaveCreateRequest(
            @NotNull(message = "Leave type is required")
            LeaveType leaveType,
            @NotNull(message = "Start date is required")
            LocalDate startDate,
            @NotNull(message = "End date is required")
            LocalDate endDate,
            @NotBlank(message = "Reason is required")
            @Size(min = 5, max = 500, message = "Reason must be between 5 and 500 characters")
            String reason
    ) {}

    public record LeaveDecisionRequest(
            @NotNull(message = "Decision status is required")
            LeaveStatus status,
            @Size(max = 400)
            String reviewComment
    ) {}

    public record LeaveResponse(
            Long id,
            Long userId,
            String userName,
            String userEmail,
            LeaveType leaveType,
            LocalDate startDate,
            LocalDate endDate,
            String reason,
            LeaveStatus status,
            String reviewedByName,
            String reviewComment,
            Instant reviewedAt,
            Instant createdAt
    ) {
        public static LeaveResponse from(LeaveRequest l) {
            return new LeaveResponse(
                    l.getId(),
                    l.getUser().getId(),
                    l.getUser().getFullName(),
                    l.getUser().getEmail(),
                    l.getLeaveType(),
                    l.getStartDate(),
                    l.getEndDate(),
                    l.getReason(),
                    l.getStatus(),
                    l.getReviewedBy() != null ? l.getReviewedBy().getFullName() : null,
                    l.getReviewComment(),
                    l.getReviewedAt(),
                    l.getCreatedAt()
            );
        }
    }
}

