package com.readynestcorp.worksphere.repository;

import com.readynestcorp.worksphere.entity.WsKudos;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface WsKudosRepository extends JpaRepository<WsKudos, Long> {
    boolean existsByTask_Id(Long taskId);
    void deleteByTask_Id(Long taskId);
    List<WsKudos> findByRecipient_IdOrderByCreatedAtDesc(Long recipientId);
    List<WsKudos> findBySender_IdOrderByCreatedAtDesc(Long senderId);
}

