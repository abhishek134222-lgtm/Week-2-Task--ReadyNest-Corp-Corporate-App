package com.readynestcorp.worksphere.controller;

import com.readynestcorp.security.CustomUserDetails;
import com.readynestcorp.worksphere.dto.WorkSphereDtos.WsAssigneeWorkloadResponse;
import com.readynestcorp.worksphere.dto.WorkSphereDtos.WsDashboardSummaryResponse;
import com.readynestcorp.worksphere.dto.WorkSphereDtos.WsMemberSummary;
import com.readynestcorp.worksphere.service.WsCheckInGuard;
import com.readynestcorp.worksphere.service.WsDashboardService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/worksphere")
public class WsDashboardController {

    private final WsDashboardService dashboardService;
    private final WsCheckInGuard checkInGuard;

    public WsDashboardController(WsDashboardService dashboardService, WsCheckInGuard checkInGuard) {
        this.dashboardService = dashboardService;
        this.checkInGuard = checkInGuard;
    }

    @GetMapping("/dashboard/summary")
    public WsDashboardSummaryResponse summary(@AuthenticationPrincipal CustomUserDetails principal) {
        checkInGuard.requireCheckedIn(principal.getUser());
        return dashboardService.getSummary(principal.getUser());
    }

    @GetMapping("/workload")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public List<WsAssigneeWorkloadResponse> workload(@AuthenticationPrincipal CustomUserDetails principal) {
        checkInGuard.requireCheckedIn(principal.getUser());
        return dashboardService.getWorkload(principal.getUser());
    }

    @GetMapping("/assignees")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public List<WsMemberSummary> assignees(@AuthenticationPrincipal CustomUserDetails principal) {
        checkInGuard.requireCheckedIn(principal.getUser());
        return dashboardService.getAssignees(principal.getUser());
    }

    @GetMapping("/projects/{projectId}/members")
    public List<WsMemberSummary> projectMembers(
            @PathVariable Long projectId,
            @AuthenticationPrincipal CustomUserDetails principal
    ) {
        checkInGuard.requireCheckedIn(principal.getUser());
        return dashboardService.getProjectMembers(projectId, principal.getUser());
    }
}

