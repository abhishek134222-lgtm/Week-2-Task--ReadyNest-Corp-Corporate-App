package com.readynestcorp.dto;

import com.readynestcorp.entity.*;
import jakarta.validation.constraints.*;

import java.time.Instant;

public final class FormDtos {

    private FormDtos() {}

    public record ContactRequest(
            @NotBlank(message = "Name is required")
            @Size(min = 2, max = 120)
            String name,

            @NotBlank(message = "Email is required")
            @Email(message = "Invalid email format")
            String email,

            @NotBlank(message = "Subject is required")
            @Size(min = 3, max = 200)
            String subject,

            @NotBlank(message = "Message is required")
            @Size(min = 10, max = 2000, message = "Message must be between 10 and 2000 characters")
            String message
    ) {}

    public record EnquiryStatusRequest(@NotNull EnquiryStatus status) {}

    public record EnquiryResponse(
            Long id,
            String name,
            String email,
            String subject,
            String message,
            EnquiryStatus status,
            Instant createdAt
    ) {
        public static EnquiryResponse from(ContactEnquiry e) {
            return new EnquiryResponse(
                    e.getId(), e.getName(), e.getEmail(), e.getSubject(),
                    e.getMessage(), e.getStatus(), e.getCreatedAt()
            );
        }
    }

    public record JobOpeningRequest(
            @NotBlank(message = "Job title is required")
            @Size(min = 2, max = 160)
            String title,

            @NotBlank(message = "Department is required")
            @Size(min = 2, max = 120)
            String department,

            @NotBlank(message = "Location is required")
            @Size(min = 2, max = 120)
            String location,

            @NotBlank(message = "Employment type is required")
            @Size(max = 40)
            String employmentType,

            @NotBlank(message = "Description is required")
            @Size(min = 10, max = 2500)
            String description,

            @Size(max = 1500)
            String requirements
    ) {}

    public record JobStatusRequest(@NotNull JobStatus status) {}

    public record JobOpeningResponse(
            Long id,
            String title,
            String department,
            String location,
            String employmentType,
            String description,
            String requirements,
            JobStatus status,
            Instant createdAt
    ) {
        public static JobOpeningResponse from(JobOpening j) {
            return new JobOpeningResponse(
                    j.getId(), j.getTitle(), j.getDepartment(), j.getLocation(),
                    j.getEmploymentType(), j.getDescription(), j.getRequirements(),
                    j.getStatus(), j.getCreatedAt()
            );
        }
    }

    public record JobApplyRequest(
            @NotBlank(message = "Google ID token is required")
            String idToken,

            @NotBlank(message = "Resume URL is required")
            @Size(max = 600)
            @Pattern(regexp = "^https://.+", message = "Resume link must start with https://")
            String resumeUrl,

            @Size(max = 160)
            String applicantName
    ) {}

    public record ApplicationStatusRequest(@NotNull ApplicationStatus status) {}

    public record JobApplicationResponse(
            Long id,
            Long jobId,
            String jobTitle,
            String applicantName,
            String verifiedEmail,
            String resumeUrl,
            ApplicationStatus status,
            Instant createdAt
    ) {
        public static JobApplicationResponse from(JobApplication a) {
            return new JobApplicationResponse(
                    a.getId(),
                    a.getJob().getId(),
                    a.getJob().getTitle(),
                    a.getApplicantName(),
                    a.getVerifiedEmail(),
                    a.getResumeUrl(),
                    a.getStatus(),
                    a.getCreatedAt()
            );
        }
    }
}

