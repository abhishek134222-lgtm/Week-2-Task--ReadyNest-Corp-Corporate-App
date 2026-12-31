package com.readynestcorp.repository;

import com.readynestcorp.entity.AccountStatus;
import com.readynestcorp.entity.Role;
import com.readynestcorp.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmailIgnoreCase(String email);
    boolean existsByEmailIgnoreCase(String email);
    boolean existsByRole(Role role);
    List<User> findByStatusOrderByCreatedAtDesc(AccountStatus status);
    List<User> findAllByOrderByCreatedAtDesc();
}

