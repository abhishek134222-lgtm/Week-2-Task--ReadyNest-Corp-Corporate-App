package com.readynestcorp.worksphere.controller;

import com.readynestcorp.security.CustomUserDetails;
import com.readynestcorp.worksphere.dto.WorkSphereDtos.WsKudosRequest;
import com.readynestcorp.worksphere.dto.WorkSphereDtos.WsKudosResponse;
import com.readynestcorp.worksphere.service.WsKudosService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/worksphere/kudos")
public class WsKudosController {

    private final WsKudosService kudosService;

    public WsKudosController(WsKudosService kudosService) {
        this.kudosService = kudosService;
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<WsKudosResponse> send(
            @Valid @RequestBody WsKudosRequest request,
            @AuthenticationPrincipal CustomUserDetails principal
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(kudosService.send(request, principal.getUser()));
    }

    @GetMapping("/received")
    public List<WsKudosResponse> received(@AuthenticationPrincipal CustomUserDetails principal) {
        return kudosService.getReceived(principal.getUser());
    }

    @GetMapping("/sent")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public List<WsKudosResponse> sent(@AuthenticationPrincipal CustomUserDetails principal) {
        return kudosService.getSent(principal.getUser());
    }
}

