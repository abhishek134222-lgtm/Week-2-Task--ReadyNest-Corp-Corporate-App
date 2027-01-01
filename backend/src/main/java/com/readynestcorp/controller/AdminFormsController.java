package com.readynestcorp.controller;

import com.readynestcorp.dto.FormDtos.*;
import com.readynestcorp.service.FormService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminFormsController {

    private final FormService formService;

    public AdminFormsController(FormService formService) {
        this.formService = formService;
    }

    @GetMapping("/enquiries")
    public List<EnquiryResponse> listEnquiries() {
        return formService.listEnquiries();
    }

    @PatchMapping("/enquiries/{id}/status")
    public EnquiryResponse updateEnquiryStatus(
            @PathVariable Long id,
            @Valid @RequestBody EnquiryStatusRequest request
    ) {
        return formService.updateEnquiryStatus(id, request.status());
    }

    @GetMapping("/jobs")
    public List<JobOpeningResponse> listAllJobs() {
        return formService.listAllJobs();
    }

    @PostMapping("/jobs")
    public ResponseEntity<JobOpeningResponse> createJob(@Valid @RequestBody JobOpeningRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(formService.createJob(request));
    }

    @PutMapping("/jobs/{id}")
    public JobOpeningResponse updateJob(
            @PathVariable Long id,
            @Valid @RequestBody JobOpeningRequest request
    ) {
        return formService.updateJob(id, request);
    }

    @PatchMapping("/jobs/{id}/status")
    public JobOpeningResponse updateJobStatus(
            @PathVariable Long id,
            @Valid @RequestBody JobStatusRequest request
    ) {
        return formService.updateJobStatus(id, request.status());
    }

    @DeleteMapping("/jobs/{id}")
    public ResponseEntity<Void> deleteJob(@PathVariable Long id) {
        formService.deleteJob(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/applications")
    public List<JobApplicationResponse> listApplications() {
        return formService.listApplications();
    }

    @PatchMapping("/applications/{id}/status")
    public JobApplicationResponse updateApplicationStatus(
            @PathVariable Long id,
            @Valid @RequestBody ApplicationStatusRequest request
    ) {
        return formService.updateApplicationStatus(id, request.status());
    }
}

