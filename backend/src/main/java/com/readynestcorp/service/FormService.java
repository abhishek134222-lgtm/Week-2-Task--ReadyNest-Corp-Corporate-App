package com.readynestcorp.service;

import com.readynestcorp.dto.FormDtos.*;
import com.readynestcorp.entity.*;
import com.readynestcorp.repository.ContactEnquiryRepository;
import com.readynestcorp.repository.JobApplicationRepository;
import com.readynestcorp.repository.JobOpeningRepository;
import com.readynestcorp.security.ContactRateLimiter;
import com.readynestcorp.security.GoogleIdTokenVerifierService;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class FormService {

    private final ContactEnquiryRepository enquiryRepository;
    private final JobOpeningRepository jobRepository;
    private final JobApplicationRepository applicationRepository;
    private final ContactRateLimiter contactRateLimiter;
    private final GoogleIdTokenVerifierService googleVerifier;

    public FormService(
            ContactEnquiryRepository enquiryRepository,
            JobOpeningRepository jobRepository,
            JobApplicationRepository applicationRepository,
            ContactRateLimiter contactRateLimiter,
            GoogleIdTokenVerifierService googleVerifier
    ) {
        this.enquiryRepository = enquiryRepository;
        this.jobRepository = jobRepository;
        this.applicationRepository = applicationRepository;
        this.contactRateLimiter = contactRateLimiter;
        this.googleVerifier = googleVerifier;
    }

    @Transactional
    public EnquiryResponse submitContact(ContactRequest req, String clientIp) {
        String key = clientIp == null || clientIp.isBlank() ? "unknown" : clientIp;
        if (!contactRateLimiter.allowRequest(key)) {
            throw new ResponseStatusException(
                    HttpStatus.TOO_MANY_REQUESTS,
                    "Too many enquiries submitted. Please try again later."
            );
        }
        ContactEnquiry enquiry = new ContactEnquiry();
        enquiry.setName(req.name().trim());
        enquiry.setEmail(req.email().trim().toLowerCase());
        enquiry.setSubject(req.subject().trim());
        enquiry.setMessage(req.message().trim());
        enquiry.setStatus(EnquiryStatus.NEW);
        return EnquiryResponse.from(enquiryRepository.save(enquiry));
    }

    @Transactional(readOnly = true)
    public List<EnquiryResponse> listEnquiries() {
        return enquiryRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(EnquiryResponse::from)
                .toList();
    }

    @Transactional
    public EnquiryResponse updateEnquiryStatus(Long id, EnquiryStatus status) {
        ContactEnquiry enquiry = enquiryRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Enquiry not found"));
        enquiry.setStatus(status);
        return EnquiryResponse.from(enquiryRepository.save(enquiry));
    }

    @Transactional(readOnly = true)
    public List<JobOpeningResponse> listOpenJobs() {
        return jobRepository.findByStatusOrderByCreatedAtDesc(JobStatus.OPEN).stream()
                .map(JobOpeningResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<JobOpeningResponse> listAllJobs() {
        return jobRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(JobOpeningResponse::from)
                .toList();
    }

    @Transactional
    public JobOpeningResponse createJob(JobOpeningRequest req) {
        JobOpening job = new JobOpening();
        job.setTitle(req.title().trim());
        job.setDepartment(req.department().trim());
        job.setLocation(req.location().trim());
        job.setEmploymentType(req.employmentType().trim());
        job.setDescription(req.description().trim());
        job.setRequirements(req.requirements() != null ? req.requirements().trim() : null);
        job.setStatus(JobStatus.OPEN);
        return JobOpeningResponse.from(jobRepository.save(job));
    }

    @Transactional
    public JobOpeningResponse updateJob(Long id, JobOpeningRequest req) {
        JobOpening job = jobRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Job opening not found"));
        job.setTitle(req.title().trim());
        job.setDepartment(req.department().trim());
        job.setLocation(req.location().trim());
        job.setEmploymentType(req.employmentType().trim());
        job.setDescription(req.description().trim());
        job.setRequirements(req.requirements() != null ? req.requirements().trim() : null);
        return JobOpeningResponse.from(jobRepository.save(job));
    }

    @Transactional
    public JobOpeningResponse updateJobStatus(Long id, JobStatus status) {
        JobOpening job = jobRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Job opening not found"));
        job.setStatus(status);
        return JobOpeningResponse.from(jobRepository.save(job));
    }

    @Transactional
    public void deleteJob(Long id) {
        if (!jobRepository.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Job opening not found");
        }
        applicationRepository.deleteByJobId(id);
        jobRepository.deleteById(id);
    }

    @Transactional
    public JobApplicationResponse applyForJob(Long jobId, JobApplyRequest req) {
        JobOpening job = jobRepository.findById(jobId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Job opening not found"));
        if (job.getStatus() != JobStatus.OPEN) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "This job opening is closed");
        }

        GoogleIdTokenVerifierService.VerifiedGoogleUser googleUser = googleVerifier.verify(req.idToken());
        if (applicationRepository.existsByJobIdAndVerifiedEmailIgnoreCase(jobId, googleUser.email())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "You have already applied for this position with " + googleUser.email()
            );
        }

        String name = (req.applicantName() != null && !req.applicantName().isBlank())
                ? req.applicantName().trim()
                : googleUser.name();

        JobApplication app = new JobApplication();
        app.setJob(job);
        app.setApplicantName(name);
        app.setVerifiedEmail(googleUser.email());
        app.setResumeUrl(req.resumeUrl().trim());
        app.setStatus(ApplicationStatus.SUBMITTED);
        return JobApplicationResponse.from(applicationRepository.save(app));
    }

    @Transactional(readOnly = true)
    public List<JobApplicationResponse> listApplications() {
        return applicationRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(JobApplicationResponse::from)
                .toList();
    }

    @Transactional
    public JobApplicationResponse updateApplicationStatus(Long id, ApplicationStatus status) {
        JobApplication app = applicationRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Application not found"));
        app.setStatus(status);
        return JobApplicationResponse.from(applicationRepository.save(app));
    }
}

