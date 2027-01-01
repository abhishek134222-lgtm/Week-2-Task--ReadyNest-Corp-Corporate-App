package com.readynestcorp.service;

import com.readynestcorp.entity.ProfileChangeRequest;
import com.readynestcorp.entity.ProfileChangeRequest.RequestStatus;
import com.readynestcorp.entity.ProfileChangeRequest.RequestType;
import com.readynestcorp.entity.User;
import com.readynestcorp.repository.ProfileChangeRequestRepository;
import com.readynestcorp.repository.UserRepository;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.List;

@Service
public class ProfileRequestService {

    public record CreateProfileRequestDto(
            @NotNull(message = "Request type is required")
            RequestType requestType,
            @Size(max = 120) String requestedFullName,
            @Size(max = 120) String requestedJobTitle,
            @Size(max = 120) String requestedDepartment,
            @NotBlank(message = "Reason is required")
            @Size(min = 5, max = 500, message = "Reason must be between 5 and 500 characters")
            String reason
    ) {}

    public record DecideProfileRequestDto(
            @NotNull(message = "Status is required")
            RequestStatus status,
            @Size(max = 400) String reviewComment,
            @Size(min = 8, max = 100, message = "New password must be at least 8 characters")
            String newPassword
    ) {}

    public record ProfileRequestResponse(
            Long id,
            Long userId,
            String userName,
            String userEmail,
            RequestType requestType,
            String requestedFullName,
            String requestedJobTitle,
            String requestedDepartment,
            String reason,
            RequestStatus status,
            String reviewedByName,
            String reviewComment,
            Instant reviewedAt,
            Instant createdAt
    ) {
        public static ProfileRequestResponse from(ProfileChangeRequest r) {
            return new ProfileRequestResponse(
                    r.getId(),
                    r.getUser().getId(),
                    r.getUser().getFullName(),
                    r.getUser().getEmail(),
                    r.getRequestType(),
                    r.getRequestedFullName(),
                    r.getRequestedJobTitle(),
                    r.getRequestedDepartment(),
                    r.getReason(),
                    r.getStatus(),
                    r.getReviewedBy() != null ? r.getReviewedBy().getFullName() : null,
                    r.getReviewComment(),
                    r.getReviewedAt(),
                    r.getCreatedAt()
            );
        }
    }

    private final ProfileChangeRequestRepository requestRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public ProfileRequestService(
            ProfileChangeRequestRepository requestRepository,
            UserRepository userRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.requestRepository = requestRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public ProfileRequestResponse createRequest(User actor, CreateProfileRequestDto dto) {
        ProfileChangeRequest req = new ProfileChangeRequest();
        req.setUser(actor);
        req.setRequestType(dto.requestType());
        if (dto.requestType() == RequestType.DETAILS_UPDATE) {
            String name = trimOrNull(dto.requestedFullName());
            String title = trimOrNull(dto.requestedJobTitle());
            String dept = trimOrNull(dto.requestedDepartment());
            if (name == null && title == null && dept == null) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Provide at least one updated detail");
            }
            req.setRequestedFullName(name);
            req.setRequestedJobTitle(title);
            req.setRequestedDepartment(dept);
        }
        req.setReason(dto.reason().trim());
        req.setStatus(RequestStatus.PENDING);
        return ProfileRequestResponse.from(requestRepository.save(req));
    }

    @Transactional(readOnly = true)
    public List<ProfileRequestResponse> myRequests(User actor) {
        return requestRepository.findByUserIdOrderByCreatedAtDesc(actor.getId()).stream()
                .map(ProfileRequestResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ProfileRequestResponse> listAll() {
        return requestRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(ProfileRequestResponse::from)
                .toList();
    }

    @Transactional
    public ProfileRequestResponse decide(Long id, DecideProfileRequestDto dto, User admin) {
        if (dto.status() != RequestStatus.APPROVED && dto.status() != RequestStatus.REJECTED) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Decision must be APPROVED or REJECTED");
        }
        ProfileChangeRequest req = requestRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Request not found"));

        if (req.getStatus() != RequestStatus.PENDING) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only pending requests can be decided");
        }

        if (dto.status() == RequestStatus.APPROVED) {
            User target = req.getUser();
            if (req.getRequestType() == RequestType.DETAILS_UPDATE) {
                if (req.getRequestedFullName() != null) target.setFullName(req.getRequestedFullName());
                if (req.getRequestedJobTitle() != null) target.setJobTitle(req.getRequestedJobTitle());
                if (req.getRequestedDepartment() != null) target.setDepartment(req.getRequestedDepartment());
                userRepository.save(target);
            } else if (req.getRequestType() == RequestType.PASSWORD_RESET) {
                if (dto.newPassword() == null || dto.newPassword().isBlank()) {
                    throw new ResponseStatusException(
                            HttpStatus.BAD_REQUEST,
                            "A new password (min 8 characters) is required to approve a password reset request"
                    );
                }
                target.setPasswordHash(passwordEncoder.encode(dto.newPassword()));
                target.setTokenVersion(target.getTokenVersion() + 1);
                userRepository.save(target);
            }
        }

        req.setStatus(dto.status());
        req.setReviewedBy(admin);
        req.setReviewComment(trimOrNull(dto.reviewComment()));
        req.setReviewedAt(Instant.now());
        return ProfileRequestResponse.from(requestRepository.save(req));
    }

    private String trimOrNull(String val) {
        return (val == null || val.isBlank()) ? null : val.trim();
    }
}

