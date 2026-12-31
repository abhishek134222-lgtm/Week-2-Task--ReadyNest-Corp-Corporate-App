package com.readynestcorp.repository;

import com.readynestcorp.entity.LeaveRequest;
import com.readynestcorp.entity.LeaveStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;

public interface LeaveRequestRepository extends JpaRepository<LeaveRequest, Long> {
    List<LeaveRequest> findByUserIdOrderByCreatedAtDesc(Long userId);
    List<LeaveRequest> findAllByOrderByCreatedAtDesc();

    @Query("""
            SELECT CASE WHEN COUNT(l) > 0 THEN true ELSE false END
            FROM LeaveRequest l
            WHERE l.user.id = :userId
              AND l.status IN :statuses
              AND l.startDate <= :endDate
              AND l.endDate >= :startDate
            """)
    boolean existsOverlapping(
            @Param("userId") Long userId,
            @Param("statuses") Collection<LeaveStatus> statuses,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate
    );

    @Query("""
            SELECT DISTINCT l FROM LeaveRequest l
            WHERE l.user.id = :managerId
               OR l.user.id IN (
                    SELECT m.id FROM Team t JOIN t.members m WHERE t.manager.id = :managerId
               )
            ORDER BY l.createdAt DESC
            """)
    List<LeaveRequest> findForManager(@Param("managerId") Long managerId);
}

