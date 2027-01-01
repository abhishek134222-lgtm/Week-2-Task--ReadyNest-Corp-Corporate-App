package com.readynestcorp.controller;

import com.readynestcorp.dto.CompanyDtos.LeaveCreateRequest;
import com.readynestcorp.dto.CompanyDtos.LeaveDecisionRequest;
import com.readynestcorp.dto.CompanyDtos.LeaveResponse;
import com.readynestcorp.security.CustomUserDetails;
import com.readynestcorp.service.LeaveService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/leaves")
public class LeaveController {

    private final LeaveService leaveService;

    public LeaveController(LeaveService leaveService) {
        this.leaveService = leaveService;
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('MANAGER', 'EMPLOYEE')")
    public ResponseEntity<LeaveResponse> createLeave(
            @AuthenticationPrincipal CustomUserDetails principal,
            @Valid @RequestBody LeaveCreateRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(leaveService.createLeave(principal.getUser(), request));
    }

    @GetMapping("/me")
    public List<LeaveResponse> myLeaves(@AuthenticationPrincipal CustomUserDetails principal) {
        return leaveService.myLeaves(principal.getUser());
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public List<LeaveResponse> teamOrAllLeaves(@AuthenticationPrincipal CustomUserDetails principal) {
        return leaveService.teamOrAllLeaves(principal.getUser());
    }

    @PatchMapping("/{id}/decide")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public LeaveResponse decideLeave(
            @PathVariable Long id,
            @Valid @RequestBody LeaveDecisionRequest request,
            @AuthenticationPrincipal CustomUserDetails principal
    ) {
        return leaveService.decideLeave(id, request, principal.getUser());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> cancelLeave(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails principal
    ) {
        leaveService.cancelLeave(id, principal.getUser());
        return ResponseEntity.noContent().build();
    }
}

