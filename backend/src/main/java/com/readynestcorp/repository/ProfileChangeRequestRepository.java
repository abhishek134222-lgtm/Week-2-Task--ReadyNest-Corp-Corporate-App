package com.readynestcorp.repository;

import com.readynestcorp.entity.ProfileChangeRequest;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ProfileChangeRequestRepository extends JpaRepository<ProfileChangeRequest, Long> {
    List<ProfileChangeRequest> findByUserIdOrderByCreatedAtDesc(Long userId);
    List<ProfileChangeRequest> findAllByOrderByCreatedAtDesc();
}

