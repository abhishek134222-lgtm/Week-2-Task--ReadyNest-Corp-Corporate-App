package com.readynestcorp.service;

import com.readynestcorp.dto.CompanyDtos.AttendanceResponse;
import com.readynestcorp.entity.AttendanceRecord;
import com.readynestcorp.entity.Role;
import com.readynestcorp.entity.User;
import com.readynestcorp.repository.AttendanceRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;

@Service
public class AttendanceService {

    public static final ZoneId IST = ZoneId.of("Asia/Kolkata");

    private final AttendanceRepository attendanceRepository;

    public AttendanceService(AttendanceRepository attendanceRepository) {
        this.attendanceRepository = attendanceRepository;
    }

    @Transactional
    public AttendanceResponse checkIn(User actor, String notes) {
        LocalDate today = LocalDate.now(IST);
        if (attendanceRepository.findByUserIdAndWorkDate(actor.getId(), today).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "You have already checked in today (" + today + ")");
        }
        AttendanceRecord record = new AttendanceRecord();
        record.setUser(actor);
        record.setWorkDate(today);
        record.setCheckInTime(Instant.now());
        if (notes != null && !notes.isBlank()) {
            record.setNotes(notes.trim());
        }
        return AttendanceResponse.from(attendanceRepository.save(record));
    }

    @Transactional
    public AttendanceResponse checkOut(User actor, String notes) {
        LocalDate today = LocalDate.now(IST);
        AttendanceRecord record = attendanceRepository.findByUserIdAndWorkDate(actor.getId(), today)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "You have not checked in today"));
        if (record.getCheckOutTime() != null) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "You have already checked out today");
        }
        record.setCheckOutTime(Instant.now());
        if (notes != null && !notes.isBlank()) {
            record.setNotes(notes.trim());
        }
        return AttendanceResponse.from(attendanceRepository.save(record));
    }

    @Transactional(readOnly = true)
    public boolean hasCheckedInToday(Long userId) {
        LocalDate today = LocalDate.now(IST);
        return attendanceRepository.findByUserIdAndWorkDate(userId, today).isPresent();
    }

    @Transactional(readOnly = true)
    public List<AttendanceResponse> myHistory(User actor) {
        return attendanceRepository.findByUserIdOrderByWorkDateDesc(actor.getId()).stream()
                .map(AttendanceResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<AttendanceResponse> teamOrAllHistory(User actor) {
        if (actor.getRole() == Role.ADMIN) {
            return attendanceRepository.findAllByOrderByWorkDateDescCheckInTimeDesc().stream()
                    .map(AttendanceResponse::from)
                    .toList();
        }
        if (actor.getRole() == Role.MANAGER) {
            return attendanceRepository.findForManager(actor.getId()).stream()
                    .map(AttendanceResponse::from)
                    .toList();
        }
        throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied");
    }
}

