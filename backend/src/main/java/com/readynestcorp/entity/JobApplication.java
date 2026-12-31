package com.readynestcorp.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(
        name = "job_applications",
        uniqueConstraints = @UniqueConstraint(name = "uk_job_app_email", columnNames = {"job_id", "verified_email"})
)
public class JobApplication {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "job_id", nullable = false)
    private JobOpening job;

    @Column(nullable = false, length = 160)
    private String applicantName;

    @Column(name = "verified_email", nullable = false, length = 180)
    private String verifiedEmail;

    @Column(nullable = false, length = 600)
    private String resumeUrl;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ApplicationStatus status = ApplicationStatus.SUBMITTED;

    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    void onCreate() {
        this.createdAt = Instant.now();
        if (this.verifiedEmail != null) {
            this.verifiedEmail = this.verifiedEmail.trim().toLowerCase();
        }
    }

    public Long getId() { return id; }
    public JobOpening getJob() { return job; }
    public void setJob(JobOpening job) { this.job = job; }
    public String getApplicantName() { return applicantName; }
    public void setApplicantName(String applicantName) { this.applicantName = applicantName; }
    public String getVerifiedEmail() { return verifiedEmail; }
    public void setVerifiedEmail(String verifiedEmail) {
        this.verifiedEmail = verifiedEmail == null ? null : verifiedEmail.trim().toLowerCase();
    }
    public String getResumeUrl() { return resumeUrl; }
    public void setResumeUrl(String resumeUrl) { this.resumeUrl = resumeUrl; }
    public ApplicationStatus getStatus() { return status; }
    public void setStatus(ApplicationStatus status) { this.status = status; }
    public Instant getCreatedAt() { return createdAt; }
}

