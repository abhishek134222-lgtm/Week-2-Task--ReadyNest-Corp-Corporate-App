package com.readynestcorp.worksphere.repository;

import com.readynestcorp.worksphere.entity.WsTask;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface WsTaskRepository extends JpaRepository<WsTask, Long> {
    List<WsTask> findAllByOrderByIdAsc();
    List<WsTask> findByProject_IdOrderByIdAsc(Long projectId);
    List<WsTask> findByProject_Team_Manager_IdOrderByDueDateAscIdAsc(Long managerId);
    List<WsTask> findByAssignedTo_IdOrderByDueDateAscIdAsc(Long userId);
}

