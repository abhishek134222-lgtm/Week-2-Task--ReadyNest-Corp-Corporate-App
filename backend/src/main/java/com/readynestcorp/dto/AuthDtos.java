package com.readynestcorp.dto;

import com.readynestcorp.entity.AccountStatus;
import com.readynestcorp.entity.Role;
import com.readynestcorp.entity.User;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;

public final class AuthDtos {

    private AuthDtos() {}

    public record LoginRequest(
            @NotBlank(message = "Email is required")
            @Email(message = "Invalid email format")
            String email,

            @NotBlank(message = "Password is required")
            String password
    ) {}

    public record RegisterRequest(
            @NotBlank(message = "Full name is required")
            @Size(min = 2, max = 120, message = "Full name must be between 2 and 120 characters")
            String fullName,

            @NotBlank(message = "Email is required")
            @Email(message = "Invalid email format")
            String email,

            @NotBlank(message = "Password is required")
            @Size(min = 8, max = 100, message = "Password must be at least 8 characters")
            String password,

            @Size(max = 120)
            String jobTitle,

            @Size(max = 120)
            String department
    ) {}

    public record ChangePasswordRequest(
            @NotBlank(message = "Current password is required")
            String currentPassword,

            @NotBlank(message = "New password is required")
            @Size(min = 8, max = 100, message = "New password must be at least 8 characters")
            String newPassword
    ) {}

    public record UpdateProfileRequest(
            @NotBlank(message = "Full name is required")
            @Size(min = 2, max = 120, message = "Full name must be between 2 and 120 characters")
            String fullName,

            @Size(max = 120)
            String jobTitle,

            @Size(max = 120)
            String department
    ) {}

    public record CreateUserRequest(
            @NotBlank(message = "Full name is required")
            @Size(min = 2, max = 120)
            String fullName,

            @NotBlank(message = "Email is required")
            @Email(message = "Invalid email format")
            String email,

            @NotBlank(message = "Password is required")
            @Size(min = 8, max = 100, message = "Password must be at least 8 characters")
            String password,

            @NotNull(message = "Role is required")
            Role role,

            @Size(max = 120)
            String jobTitle,

            @Size(max = 120)
            String department
    ) {}

    public record UpdateUserRoleRequest(
            @NotNull(message = "Role is required")
            Role role
    ) {}

    public record UpdateUserStatusRequest(
            boolean active
    ) {}

    public record UserResponse(
            Long id,
            String fullName,
            String email,
            Role role,
            AccountStatus status,
            boolean active,
            String jobTitle,
            String department,
            Instant createdAt
    ) {
        public static UserResponse from(User u) {
            return new UserResponse(
                    u.getId(),
                    u.getFullName(),
                    u.getEmail(),
                    u.getRole(),
                    u.getStatus(),
                    u.isActive(),
                    u.getJobTitle(),
                    u.getDepartment(),
                    u.getCreatedAt()
            );
        }
    }

    public record AuthResponse(
            String token,
            UserResponse user
    ) {}
}

