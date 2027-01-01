package com.readynestcorp.config;

import com.readynestcorp.entity.JobOpening;
import com.readynestcorp.entity.JobStatus;
import com.readynestcorp.repository.JobOpeningRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class JobBootstrap implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(JobBootstrap.class);

    private final JobOpeningRepository jobOpeningRepository;

    public JobBootstrap(JobOpeningRepository jobOpeningRepository) {
        this.jobOpeningRepository = jobOpeningRepository;
    }

    @Override
    public void run(String... args) {
        if (jobOpeningRepository.count() > 0) {
            return;
        }

        List<JobOpening> defaults = List.of(
                createJob(
                        "Full Stack Engineer (Java & React)",
                        "Software Engineering · Lead: Aarav Sharma",
                        "Zirakpur, Punjab",
                        "FULL_TIME",
                        "Build scalable Spring Boot APIs and modern React interfaces powering ReadyNestCorp enterprise products and internal platforms.",
                        "• Proficiency in Java / Spring Boot & TypeScript / React\n• Experience with PostgreSQL and REST API design\n• Strong focus on clean architecture and testing"
                ),
                createJob(
                        "Cloud & DevOps Engineer",
                        "Cloud Operations · Lead: Priya Nair",
                        "Chandigarh (Hybrid)",
                        "FULL_TIME",
                        "Manage production deployments, container orchestration, monitoring, and 99.99% uptime infrastructure across cloud environments.",
                        "• Hands-on experience with Docker, CI/CD pipelines, and Linux\n• Familiarity with cloud networking, TLS, and observability\n• Automated infrastructure provisioning mindset"
                ),
                createJob(
                        "AI & Automation Engineer",
                        "Cognitive Systems · Lead: Ananya Iyer",
                        "Mohali, Punjab",
                        "FULL_TIME",
                        "Design and integrate LLM workflows, intelligent analytics, and automated business pipelines across client and internal ecosystems.",
                        "• Strong Python & API integration skills\n• Experience building agentic or retrieval workflows\n• Ability to ship reliable production automation"
                ),
                createJob(
                        "Data Analytics Specialist",
                        "Business Intelligence · Lead: Rohan Verma",
                        "Remote (India)",
                        "FULL_TIME",
                        "Transform operational and e-commerce datasets into clear dashboards, forecasting models, and actionable executive reporting.",
                        "• Strong SQL, Python/Pandas, and data visualization skills\n• Experience designing clean KPI metrics and reporting pipelines\n• Clear communication with product and leadership teams"
                )
        );

        jobOpeningRepository.saveAll(defaults);
        log.info("Seeded {} default job openings.", defaults.size());
    }

    private JobOpening createJob(
            String title,
            String department,
            String location,
            String employmentType,
            String description,
            String requirements
    ) {
        JobOpening job = new JobOpening();
        job.setTitle(title);
        job.setDepartment(department);
        job.setLocation(location);
        job.setEmploymentType(employmentType);
        job.setDescription(description);
        job.setRequirements(requirements);
        job.setStatus(JobStatus.OPEN);
        return job;
    }
}

