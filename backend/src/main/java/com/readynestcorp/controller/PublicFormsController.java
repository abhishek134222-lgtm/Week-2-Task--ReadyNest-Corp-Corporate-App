package com.readynestcorp.controller;

import com.readynestcorp.dto.FormDtos.*;
import com.readynestcorp.service.FormService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/public")
public class PublicFormsController {

    private final FormService formService;

    public PublicFormsController(FormService formService) {
        this.formService = formService;
    }

    @PostMapping("/contact")
    public ResponseEntity<EnquiryResponse> submitContact(
            @Valid @RequestBody ContactRequest request,
            HttpServletRequest httpRequest
    ) {
        String ip = extractClientIp(httpRequest);
        return ResponseEntity.status(HttpStatus.CREATED).body(formService.submitContact(request, ip));
    }

    @GetMapping("/jobs")
    public List<JobOpeningResponse> listOpenJobs() {
        return formService.listOpenJobs();
    }

    @PostMapping("/jobs/{jobId}/apply")
    public ResponseEntity<JobApplicationResponse> applyForJob(
            @PathVariable Long jobId,
            @Valid @RequestBody JobApplyRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(formService.applyForJob(jobId, request));
    }

    private String extractClientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }
}

