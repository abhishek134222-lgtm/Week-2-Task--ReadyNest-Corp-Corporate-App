package com.readynestcorp;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.nimbusds.jwt.JWTClaimsSet;
import com.readynestcorp.entity.Role;
import com.readynestcorp.repository.ContactEnquiryRepository;
import com.readynestcorp.repository.JobApplicationRepository;
import com.readynestcorp.repository.JobOpeningRepository;
import com.readynestcorp.repository.UserRepository;
import com.readynestcorp.security.GoogleIdTokenVerifierService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.Date;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.doReturn;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
class FormsAndGoogleAuthTests {

    @Autowired private MockMvc mockMvc;
    @Autowired private ContactEnquiryRepository enquiryRepository;
    @Autowired private JobApplicationRepository applicationRepository;
    @Autowired private JobOpeningRepository jobRepository;
    @Autowired private UserRepository userRepository;

    @MockitoSpyBean
    private GoogleIdTokenVerifierService googleVerifier;

    private final ObjectMapper objectMapper = new ObjectMapper();

    @BeforeEach
    void cleanup() {
        applicationRepository.deleteAll();
        jobRepository.deleteAll();
        enquiryRepository.deleteAll();
        userRepository.findAll().stream()
                .filter(u -> u.getRole() != Role.ADMIN)
                .forEach(u -> userRepository.deleteById(u.getId()));
    }

    private String login(String email, String password) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", email, "password", password))))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).get("token").asText();
    }

    @Test
    void contactFormIsPublicValidatedAndRateLimited() throws Exception {
        // Validation rejects short message
        mockMvc.perform(post("/api/public/contact")
                        .header("X-Forwarded-For", "192.168.10.50")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Riya","email":"riya@example.com","subject":"Hi","message":"Short"}
                                """))
                .andExpect(status().isBadRequest());

        // 5 valid submissions succeed
        for (int i = 0; i < 5; i++) {
            mockMvc.perform(post("/api/public/contact")
                            .header("X-Forwarded-For", "192.168.10.50")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                    {"name":"Riya","email":"riya@example.com","subject":"Partnership","message":"Looking to collaborate with ReadyNestCorp."}
                                    """))
                    .andExpect(status().isCreated())
                    .andExpect(jsonPath("$.status").value("NEW"));
        }

        // 6th is rate limited
        mockMvc.perform(post("/api/public/contact")
                        .header("X-Forwarded-For", "192.168.10.50")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Riya","email":"riya@example.com","subject":"Partnership","message":"Looking to collaborate with ReadyNestCorp."}
                                """))
                .andExpect(status().isTooManyRequests());
    }

    @Test
    void adminOnlyEnquiriesAndJobsAndGoogleApplyFlow() throws Exception {
        String adminToken = login("admin@readynestcorp.test", "AdminPass123!");

        // Create manager and verify manager cannot access /api/admin/enquiries
        mockMvc.perform(post("/api/users")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"fullName":"Mgr","email":"mgrform@readynestcorp.test","password":"Password123!","role":"MANAGER"}
                                """))
                .andExpect(status().isCreated());
        String mgrToken = login("mgrform@readynestcorp.test", "Password123!");

        mockMvc.perform(get("/api/admin/enquiries").header("Authorization", "Bearer " + mgrToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/admin/jobs").header("Authorization", "Bearer " + mgrToken))
                .andExpect(status().isForbidden());

        // Admin creates job opening
        MvcResult jobRes = mockMvc.perform(post("/api/admin/jobs")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title":"Backend Engineer",
                                  "department":"Engineering",
                                  "location":"Bengaluru",
                                  "employmentType":"FULL_TIME",
                                  "description":"Build reliable Java and Spring Boot services.",
                                  "requirements":"Java, Spring Boot, PostgreSQL"
                                }
                                """))
                .andExpect(status().isCreated())
                .andReturn();
        long jobId = objectMapper.readTree(jobRes.getResponse().getContentAsString()).get("id").asLong();

        // Public sees open job
        mockMvc.perform(get("/api/public/jobs"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].title").value("Backend Engineer"));

        // Mock verified Google user for apply endpoint
        doReturn(new GoogleIdTokenVerifierService.VerifiedGoogleUser("candidate@gmail.com", "Candidate One"))
                .when(googleVerifier).verify("valid-google-token");

        // Non-https resume rejected
        mockMvc.perform(post("/api/public/jobs/" + jobId + "/apply")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"idToken":"valid-google-token","resumeUrl":"http://insecure.example.com/cv.pdf"}
                                """))
                .andExpect(status().isBadRequest());

        // Valid application succeeds and creates NO user account
        mockMvc.perform(post("/api/public/jobs/" + jobId + "/apply")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"idToken":"valid-google-token","resumeUrl":"https://drive.google.com/file/d/abc/view"}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.verifiedEmail").value("candidate@gmail.com"))
                .andExpect(jsonPath("$.status").value("SUBMITTED"));

        assertThat(userRepository.existsByEmailIgnoreCase("candidate@gmail.com")).isFalse();

        // Duplicate application for same email and job rejected
        mockMvc.perform(post("/api/public/jobs/" + jobId + "/apply")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"idToken":"valid-google-token","resumeUrl":"https://drive.google.com/file/d/abc/view"}
                                """))
                .andExpect(status().isConflict());

        // Admin closes job
        mockMvc.perform(patch("/api/admin/jobs/" + jobId + "/status")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"CLOSED\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CLOSED"));
    }

    @Test
    void googleClaimValidationChecksIssuerAudienceExpiryAndVerifiedEmail() {
        Date future = Date.from(Instant.now().plusSeconds(300));
        Date past = Date.from(Instant.now().minusSeconds(60));

        // Wrong issuer
        JWTClaimsSet badIssuer = new JWTClaimsSet.Builder()
                .issuer("https://evil.example.com")
                .audience("test-google-client-id.apps.googleusercontent.com")
                .expirationTime(future)
                .claim("email", "u@gmail.com")
                .claim("email_verified", true)
                .build();
        assertThatThrownBy(() -> googleVerifier.validateClaims(badIssuer))
                .isInstanceOf(ResponseStatusException.class);

        // Wrong audience
        JWTClaimsSet badAudience = new JWTClaimsSet.Builder()
                .issuer("https://accounts.google.com")
                .audience("wrong-client-id")
                .expirationTime(future)
                .claim("email", "u@gmail.com")
                .claim("email_verified", true)
                .build();
        assertThatThrownBy(() -> googleVerifier.validateClaims(badAudience))
                .isInstanceOf(ResponseStatusException.class);

        // Expired
        JWTClaimsSet expired = new JWTClaimsSet.Builder()
                .issuer("https://accounts.google.com")
                .audience("test-google-client-id.apps.googleusercontent.com")
                .expirationTime(past)
                .claim("email", "u@gmail.com")
                .claim("email_verified", true)
                .build();
        assertThatThrownBy(() -> googleVerifier.validateClaims(expired))
                .isInstanceOf(ResponseStatusException.class);

        // Unverified email
        JWTClaimsSet unverified = new JWTClaimsSet.Builder()
                .issuer("https://accounts.google.com")
                .audience("test-google-client-id.apps.googleusercontent.com")
                .expirationTime(future)
                .claim("email", "u@gmail.com")
                .claim("email_verified", false)
                .build();
        assertThatThrownBy(() -> googleVerifier.validateClaims(unverified))
                .isInstanceOf(ResponseStatusException.class);

        // Valid
        JWTClaimsSet valid = new JWTClaimsSet.Builder()
                .issuer("https://accounts.google.com")
                .audience("test-google-client-id.apps.googleusercontent.com")
                .expirationTime(future)
                .claim("email", "U@Gmail.com")
                .claim("name", "Valid User")
                .claim("email_verified", true)
                .build();
        var user = googleVerifier.validateClaims(valid);
        assertThat(user.email()).isEqualTo("u@gmail.com");
        assertThat(user.name()).isEqualTo("Valid User");
    }
}

