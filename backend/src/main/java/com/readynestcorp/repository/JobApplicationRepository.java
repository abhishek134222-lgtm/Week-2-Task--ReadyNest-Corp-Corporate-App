package com.readynestcorp.repository;

import com.readynestcorp.entity.JobApplication;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface JobApplicationRepository extends JpaRepository<JobApplication, Long> {
    boolean existsByJobIdAndVerifiedEmailIgnoreCase(Long jobId, String verifiedEmail);
    List<JobApplication> findAllByOrderByCreatedAtDesc();
    void deleteByJobId(Long jobId);
}

