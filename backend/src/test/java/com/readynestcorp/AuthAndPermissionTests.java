package com.readynestcorp;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.readynestcorp.entity.Role;
import com.readynestcorp.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
class AuthAndPermissionTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private com.readynestcorp.repository.ProfileChangeRequestRepository profileRequestRepository;

    private final ObjectMapper objectMapper = new ObjectMapper();

    @BeforeEach
    void cleanNonAdminUsers() {
        profileRequestRepository.deleteAll();
        userRepository.findAll().stream()
                .filter(u -> u.getRole() != Role.ADMIN)
                .forEach(u -> userRepository.deleteById(u.getId()));
    }

    private String loginAndGetToken(String email, String password) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                java.util.Map.of("email", email, "password", password)
                        )))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode json = objectMapper.readTree(res.getResponse().getContentAsString());
        return json.get("token").asText();
    }

    @Test
    void adminBootstrapCanLoginAndCreateUsers() throws Exception {
        String adminToken = loginAndGetToken("admin@readynestcorp.test", "AdminPass123!");
        assertThat(adminToken).isNotBlank();

        mockMvc.perform(post("/api/users")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "fullName": "Maya Manager",
                                  "email": "maya@readynestcorp.test",
                                  "password": "Password123!",
                                  "role": "MANAGER",
                                  "department": "Engineering"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.role").value("MANAGER"))
                .andExpect(jsonPath("$.status").value("ACTIVE"));
    }

    @Test
    void publicRegistrationRequiresApprovalAndBlocksLoginUntilApproved() throws Exception {
        MvcResult regRes = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "fullName": "Alex Employee",
                                  "email": "alex@readynestcorp.test",
                                  "password": "Password123!"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.role").value("EMPLOYEE"))
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andReturn();

        long userId = objectMapper.readTree(regRes.getResponse().getContentAsString()).get("id").asLong();

        // Pending user cannot log in
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email": "alex@readynestcorp.test", "password": "Password123!"}
                                """))
                .andExpect(status().isForbidden());

        // Admin approves user
        String adminToken = loginAndGetToken("admin@readynestcorp.test", "AdminPass123!");
        mockMvc.perform(patch("/api/users/" + userId + "/approve")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ACTIVE"));

        // Approved user can now log in
        String empToken = loginAndGetToken("alex@readynestcorp.test", "Password123!");

        // Employee cannot list or create users
        mockMvc.perform(get("/api/users").header("Authorization", "Bearer " + empToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/users")
                        .header("Authorization", "Bearer " + empToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"fullName":"Xavier","email":"x@readynestcorp.test","password":"Password123!","role":"ADMIN"}
                                """))
                .andExpect(status().isForbidden());
    }

    @Test
    void changePasswordInvalidatesOldTokens() throws Exception {
        String adminToken = loginAndGetToken("admin@readynestcorp.test", "AdminPass123!");
        mockMvc.perform(post("/api/users")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"fullName":"Sam","email":"sam@readynestcorp.test","password":"Password123!","role":"EMPLOYEE"}
                                """))
                .andExpect(status().isCreated());

        String oldToken = loginAndGetToken("sam@readynestcorp.test", "Password123!");

        mockMvc.perform(post("/api/auth/change-password")
                        .header("Authorization", "Bearer " + oldToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"currentPassword":"Password123!","newPassword":"NewPassword456!"}
                                """))
                .andExpect(status().isOk());

        // Old token is rejected
        mockMvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + oldToken))
                .andExpect(status().isUnauthorized());

        // New password works
        String newToken = loginAndGetToken("sam@readynestcorp.test", "NewPassword456!");
        mockMvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + newToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("sam@readynestcorp.test"));
    }

    @Test
    void deactivatedUserIsBlocked() throws Exception {
        String adminToken = loginAndGetToken("admin@readynestcorp.test", "AdminPass123!");
        MvcResult createRes = mockMvc.perform(post("/api/users")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"fullName":"Deact","email":"deact@readynestcorp.test","password":"Password123!","role":"EMPLOYEE"}
                                """))
                .andExpect(status().isCreated())
                .andReturn();
        long uid = objectMapper.readTree(createRes.getResponse().getContentAsString()).get("id").asLong();
        String userToken = loginAndGetToken("deact@readynestcorp.test", "Password123!");

        mockMvc.perform(patch("/api/users/" + uid + "/active")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"active\":false}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.active").value(false));

        mockMvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + userToken))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"deact@readynestcorp.test\",\"password\":\"Password123!\"}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void loginRateLimiterBlocksAfterFiveFailures() throws Exception {
        for (int i = 0; i < 5; i++) {
            mockMvc.perform(post("/api/auth/login")
                            .header("X-Forwarded-For", "10.0.0.99")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"email\":\"ratelimit@readynestcorp.test\",\"password\":\"WrongPass123!\"}"))
                    .andExpect(status().isUnauthorized());
        }

        mockMvc.perform(post("/api/auth/login")
                        .header("X-Forwarded-For", "10.0.0.99")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"ratelimit@readynestcorp.test\",\"password\":\"WrongPass123!\"}"))
                .andExpect(status().isTooManyRequests());
    }

    @Test
    void onlyAdminEditsDetailsAndEmployeesUseChangeRequests() throws Exception {
        String adminToken = loginAndGetToken("admin@readynestcorp.test", "AdminPass123!");

        MvcResult empRes = mockMvc.perform(post("/api/users")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"fullName":"Priya Emp","email":"priya@readynestcorp.test","password":"Password123!","role":"EMPLOYEE","department":"Ops"}
                                """))
                .andExpect(status().isCreated())
                .andReturn();
        long empId = objectMapper.readTree(empRes.getResponse().getContentAsString()).get("id").asLong();

        MvcResult admin2Res = mockMvc.perform(post("/api/users")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"fullName":"Second Admin","email":"admin2@readynestcorp.test","password":"Password123!","role":"ADMIN"}
                                """))
                .andExpect(status().isCreated())
                .andReturn();
        long admin2Id = objectMapper.readTree(admin2Res.getResponse().getContentAsString()).get("id").asLong();

        String empToken = loginAndGetToken("priya@readynestcorp.test", "Password123!");

        // Employee cannot directly edit /api/auth/me
        mockMvc.perform(put("/api/auth/me")
                        .header("Authorization", "Bearer " + empToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fullName\":\"Hacked\",\"jobTitle\":\"CEO\",\"department\":\"Exec\"}"))
                .andExpect(status().isForbidden());

        // Admin cannot edit or delete another Admin
        mockMvc.perform(put("/api/users/" + admin2Id)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fullName\":\"Modified\",\"jobTitle\":\"X\",\"department\":\"Y\"}"))
                .andExpect(status().isForbidden());

        mockMvc.perform(delete("/api/users/" + admin2Id)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isForbidden());

        // Admin can edit employee directly
        mockMvc.perform(put("/api/users/" + empId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fullName\":\"Priya Updated\",\"jobTitle\":\"Analyst\",\"department\":\"Product\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fullName").value("Priya Updated"));

        // Employee submits a detail change request and Admin approves it
        MvcResult reqRes = mockMvc.perform(post("/api/profile-requests")
                        .header("Authorization", "Bearer " + empToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"requestType":"DETAILS_UPDATE","requestedJobTitle":"Senior Analyst","reason":"Promotion update"}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andReturn();
        long reqId = objectMapper.readTree(reqRes.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(patch("/api/profile-requests/" + reqId + "/decide")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"APPROVED\",\"reviewComment\":\"Updated\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("APPROVED"));

        mockMvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + empToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.jobTitle").value("Senior Analyst"));
    }
}
