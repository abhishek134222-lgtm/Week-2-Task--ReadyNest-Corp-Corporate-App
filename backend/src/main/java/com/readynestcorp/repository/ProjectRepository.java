package com.readynestcorp.repository;

import com.readynestcorp.entity.Project;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface ProjectRepository extends JpaRepository<Project, Long> {
    List<Project> findAllByOrderByCreatedAtDesc();

    @Query("SELECT DISTINCT p FROM Project p JOIN p.team t LEFT JOIN t.members m WHERE t.manager.id = :userId OR m.id = :userId ORDER BY p.createdAt DESC")
    List<Project> findAccessibleByUser(@Param("userId") Long userId);
}

