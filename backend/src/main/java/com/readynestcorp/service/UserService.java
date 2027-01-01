package com.readynestcorp.service;

import com.readynestcorp.dto.AuthDtos.*;
import com.readynestcorp.entity.AccountStatus;
import com.readynestcorp.entity.Role;
import com.readynestcorp.entity.User;
import com.readynestcorp.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public UserService(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public List<UserResponse> listAll() {
        return userRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(UserResponse::from)
                .toList();
    }

    public List<UserResponse> listPending() {
        return userRepository.findByStatusOrderByCreatedAtDesc(AccountStatus.PENDING).stream()
                .map(UserResponse::from)
                .toList();
    }

    @Transactional
    public UserResponse createUser(CreateUserRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "An account with this email already exists");
        }
        User user = new User();
        user.setFullName(request.fullName().trim());
        user.setEmail(normalizedEmail);
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setRole(request.role());
        user.setStatus(AccountStatus.ACTIVE);
        user.setActive(true);
        user.setJobTitle(trimOrNull(request.jobTitle()));
        user.setDepartment(trimOrNull(request.department()));
        return UserResponse.from(userRepository.save(user));
    }

    @Transactional
    public UserResponse approveUser(Long id, Role actorRole) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
        if (actorRole == Role.MANAGER) {
            if (user.getRole() != Role.EMPLOYEE) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Managers can only approve employee accounts");
            }
            if (user.getStatus() != AccountStatus.PENDING) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Managers can only approve pending employee accounts");
            }
        }
        user.setStatus(AccountStatus.ACTIVE);
        user.setActive(true);
        return UserResponse.from(userRepository.save(user));
    }

    @Transactional
    public UserResponse rejectUser(Long id, Role actorRole) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
        if (actorRole == Role.MANAGER) {
            if (user.getRole() != Role.EMPLOYEE) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Managers can only reject employee accounts");
            }
            if (user.getStatus() != AccountStatus.PENDING) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Managers can only reject pending employee accounts");
            }
        }
        user.setStatus(AccountStatus.REJECTED);
        user.setActive(false);
        user.setTokenVersion(user.getTokenVersion() + 1);
        return UserResponse.from(userRepository.save(user));
    }

    @Transactional
    public UserResponse updateUserDetails(Long id, UpdateProfileRequest request, Long currentUserId) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
        if (user.getRole() == Role.ADMIN && !id.equals(currentUserId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You cannot edit another admin account");
        }
        user.setFullName(request.fullName().trim());
        user.setJobTitle(trimOrNull(request.jobTitle()));
        user.setDepartment(trimOrNull(request.department()));
        return UserResponse.from(userRepository.save(user));
    }

    @Transactional
    public UserResponse updateRole(Long id, Role newRole, Long currentUserId) {
        if (id.equals(currentUserId) && newRole != Role.ADMIN) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "You cannot demote your own admin account");
        }
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
        if (user.getRole() == Role.ADMIN && !id.equals(currentUserId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You cannot change another admin's role");
        }
        user.setRole(newRole);
        user.setTokenVersion(user.getTokenVersion() + 1);
        return UserResponse.from(userRepository.save(user));
    }

    @Transactional
    public UserResponse updateActive(Long id, boolean active, Long currentUserId) {
        if (id.equals(currentUserId) && !active) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "You cannot deactivate your own account");
        }
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
        if (user.getRole() == Role.ADMIN && !id.equals(currentUserId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You cannot deactivate another admin account");
        }
        user.setActive(active);
        if (!active) {
            user.setTokenVersion(user.getTokenVersion() + 1);
        }
        return UserResponse.from(userRepository.save(user));
    }

    @Transactional
    public void deleteUser(Long id, Long currentUserId) {
        if (id.equals(currentUserId)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "You cannot delete your own account");
        }
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
        if (user.getRole() == Role.ADMIN) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You cannot delete another admin account");
        }
        userRepository.deleteById(id);
        userRepository.flush();
    }

    private String trimOrNull(String val) {
        if (val == null || val.isBlank()) return null;
        return val.trim();
    }
}

