package com.readynestcorp.worksphere.controller;

import com.readynestcorp.security.CustomUserDetails;
import com.readynestcorp.worksphere.dto.WorkSphereDtos.WsTaskHistoryResponse;
import com.readynestcorp.worksphere.dto.WorkSphereDtos.WsTaskRequest;
import com.readynestcorp.worksphere.dto.WorkSphereDtos.WsTaskResponse;
import com.readynestcorp.worksphere.dto.WorkSphereDtos.WsTaskStatusRequest;
import com.readynestcorp.worksphere.service.WsCheckInGuard;
import com.readynestcorp.worksphere.service.WsTaskService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/worksphere/tasks")
public class WsTaskController {

    private final WsTaskService taskService;
    private final WsCheckInGuard checkInGuard;

    public WsTaskController(WsTaskService taskService, WsCheckInGuard checkInGuard) {
        this.taskService = taskService;
        this.checkInGuard = checkInGuard;
    }

    @GetMapping
    public List<WsTaskResponse> list(
            @RequestParam(required = false) Long projectId,
            @AuthenticationPrincipal CustomUserDetails principal
    ) {
        checkInGuard.requireCheckedIn(principal.getUser());
        return taskService.listForUser(principal.getUser(), projectId);
    }

    @GetMapping("/history")
    public WsTaskHistoryResponse history(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Long projectId,
            @RequestParam(required = false) Long assigneeId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @AuthenticationPrincipal CustomUserDetails principal
    ) {
        checkInGuard.requireCheckedIn(principal.getUser());
        return taskService.findHistoryForUser(principal.getUser(), page, size, search, projectId, assigneeId, from, to);
    }

    @GetMapping("/{id}")
    public WsTaskResponse getById(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails principal
    ) {
        checkInGuard.requireCheckedIn(principal.getUser());
        return taskService.getById(id, principal.getUser());
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<WsTaskResponse> create(
            @Valid @RequestBody WsTaskRequest request,
            @AuthenticationPrincipal CustomUserDetails principal
    ) {
        checkInGuard.requireCheckedIn(principal.getUser());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(taskService.create(request, principal.getUser()));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public WsTaskResponse update(
            @PathVariable Long id,
            @Valid @RequestBody WsTaskRequest request,
            @AuthenticationPrincipal CustomUserDetails principal
    ) {
        checkInGuard.requireCheckedIn(principal.getUser());
        return taskService.update(id, request, principal.getUser());
    }

    @PatchMapping("/{id}/status")
    public WsTaskResponse updateStatus(
            @PathVariable Long id,
            @Valid @RequestBody WsTaskStatusRequest request,
            @AuthenticationPrincipal CustomUserDetails principal
    ) {
        checkInGuard.requireCheckedIn(principal.getUser());
        return taskService.updateStatus(id, request.status(), principal.getUser());
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails principal
    ) {
        checkInGuard.requireCheckedIn(principal.getUser());
        taskService.delete(id, principal.getUser());
    }
}

