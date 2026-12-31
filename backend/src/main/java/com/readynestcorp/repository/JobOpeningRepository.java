package com.readynestcorp.repository;

import com.readynestcorp.entity.JobOpening;
import com.readynestcorp.entity.JobStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface JobOpeningRepository extends JpaRepository<JobOpening, Long> {
    List<JobOpening> findByStatusOrderByCreatedAtDesc(JobStatus status);
    List<JobOpening> findAllByOrderByCreatedAtDesc();
}

