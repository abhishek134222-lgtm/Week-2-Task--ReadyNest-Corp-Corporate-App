package com.readynestcorp.controller;

import com.readynestcorp.security.CustomUserDetails;
import com.readynestcorp.service.ProfileRequestService;
import com.readynestcorp.service.ProfileRequestService.*;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/profile-requests")
public class ProfileRequestController {

    private final ProfileRequestService profileRequestService;

    public ProfileRequestController(ProfileRequestService profileRequestService) {
        this.profileRequestService = profileRequestService;
    }

    @PostMapping
    public ResponseEntity<ProfileRequestResponse> create(
            @AuthenticationPrincipal CustomUserDetails principal,
            @Valid @RequestBody CreateProfileRequestDto dto
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(profileRequestService.createRequest(principal.getUser(), dto));
    }

    @GetMapping("/me")
    public List<ProfileRequestResponse> myRequests(@AuthenticationPrincipal CustomUserDetails principal) {
        return profileRequestService.myRequests(principal.getUser());
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public List<ProfileRequestResponse> listAll() {
        return profileRequestService.listAll();
    }

    @PatchMapping("/{id}/decide")
    @PreAuthorize("hasRole('ADMIN')")
    public ProfileRequestResponse decide(
            @PathVariable Long id,
            @Valid @RequestBody DecideProfileRequestDto dto,
            @AuthenticationPrincipal CustomUserDetails principal
    ) {
        return profileRequestService.decide(id, dto, principal.getUser());
    }
}

