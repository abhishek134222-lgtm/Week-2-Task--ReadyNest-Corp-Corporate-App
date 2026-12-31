package com.readynestcorp.controller;

import com.readynestcorp.dto.CompanyDtos.AttendanceActionRequest;
import com.readynestcorp.dto.CompanyDtos.AttendanceResponse;
import com.readynestcorp.security.CustomUserDetails;
import com.readynestcorp.service.AttendanceService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/attendance")
public class AttendanceController {

    private final AttendanceService attendanceService;

    public AttendanceController(AttendanceService attendanceService) {
        this.attendanceService = attendanceService;
    }

    @PostMapping("/check-in")
    public ResponseEntity<AttendanceResponse> checkIn(
            @AuthenticationPrincipal CustomUserDetails principal,
            @Valid @RequestBody(required = false) AttendanceActionRequest request
    ) {
        String notes = request != null ? request.notes() : null;
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(attendanceService.checkIn(principal.getUser(), notes));
    }

    @PostMapping("/check-out")
    public AttendanceResponse checkOut(
            @AuthenticationPrincipal CustomUserDetails principal,
            @Valid @RequestBody(required = false) AttendanceActionRequest request
    ) {
        String notes = request != null ? request.notes() : null;
        return attendanceService.checkOut(principal.getUser(), notes);
    }

    @GetMapping("/me")
    public List<AttendanceResponse> myHistory(@AuthenticationPrincipal CustomUserDetails principal) {
        return attendanceService.myHistory(principal.getUser());
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public List<AttendanceResponse> teamOrAllHistory(@AuthenticationPrincipal CustomUserDetails principal) {
        return attendanceService.teamOrAllHistory(principal.getUser());
    }
}

