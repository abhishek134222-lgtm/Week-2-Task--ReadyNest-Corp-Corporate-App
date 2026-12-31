package com.readynestcorp.repository;

import com.readynestcorp.entity.AttendanceRecord;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface AttendanceRepository extends JpaRepository<AttendanceRecord, Long> {
    Optional<AttendanceRecord> findByUserIdAndWorkDate(Long userId, LocalDate workDate);
    List<AttendanceRecord> findByUserIdOrderByWorkDateDesc(Long userId);
    List<AttendanceRecord> findAllByOrderByWorkDateDescCheckInTimeDesc();

    @Query("""
            SELECT DISTINCT a FROM AttendanceRecord a
            WHERE a.user.id = :managerId
               OR a.user.id IN (
                    SELECT m.id FROM Team t JOIN t.members m WHERE t.manager.id = :managerId
               )
            ORDER BY a.workDate DESC, a.checkInTime DESC
            """)
    List<AttendanceRecord> findForManager(@Param("managerId") Long managerId);
}

