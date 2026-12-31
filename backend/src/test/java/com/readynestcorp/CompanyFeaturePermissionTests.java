package com.readynestcorp;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.readynestcorp.entity.Role;
import com.readynestcorp.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Map;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
class CompanyFeaturePermissionTests {

    @Autowired private MockMvc mockMvc;
    @Autowired private UserRepository userRepository;
    @Autowired private TeamRepository teamRepository;
    @Autowired private ProjectRepository projectRepository;
    @Autowired private AttendanceRepository attendanceRepository;
    @Autowired private LeaveRequestRepository leaveRequestRepository;

    private final ObjectMapper objectMapper = new ObjectMapper();

    @BeforeEach
    void cleanup() {
        leaveRequestRepository.deleteAll();
        attendanceRepository.deleteAll();
        projectRepository.deleteAll();
        teamRepository.deleteAll();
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

    private long createUser(String adminToken, String name, String email, Role role) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/users")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fullName", name,
                                "email", email,
                                "password", "Password123!",
                                "role", role.name()
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).get("id").asLong();
    }

    @Test
    void managerHandlesOnlyOwnTeamAndProjects() throws Exception {
        String adminToken = login("admin@readynestcorp.test", "AdminPass123!");
        long mgr1Id = createUser(adminToken, "Manager One", "mgr1@readynestcorp.test", Role.MANAGER);
        createUser(adminToken, "Manager Two", "mgr2@readynestcorp.test", Role.MANAGER);
        long emp1Id = createUser(adminToken, "Emp One", "emp1@readynestcorp.test", Role.EMPLOYEE);

        MvcResult team1Res = mockMvc.perform(post("/api/teams")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Platform","description":"Core","managerId":%d,"memberIds":[%d]}
                                """.formatted(mgr1Id, emp1Id)))
                .andExpect(status().isCreated())
                .andReturn();
        long team1Id = objectMapper.readTree(team1Res.getResponse().getContentAsString()).get("id").asLong();

        String mgr1Token = login("mgr1@readynestcorp.test", "Password123!");
        String mgr2Token = login("mgr2@readynestcorp.test", "Password123!");

        // Mgr2 cannot update Mgr1's team or create a project in it
        mockMvc.perform(put("/api/teams/" + team1Id)
                        .header("Authorization", "Bearer " + mgr2Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Hijacked\",\"description\":\"No\"}"))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/projects")
                        .header("Authorization", "Bearer " + mgr2Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Unauthorized Project","teamId":%d}
                                """.formatted(team1Id)))
                .andExpect(status().isForbidden());

        // Mgr1 can create a project in their own team
        mockMvc.perform(post("/api/projects")
                        .header("Authorization", "Bearer " + mgr1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Core API","teamId":%d,"status":"ACTIVE"}
                                """.formatted(team1Id)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.teamName").value("Platform"));
    }

    @Test
    void attendanceAllowsOncePerDayInAsiaKolkata() throws Exception {
        String adminToken = login("admin@readynestcorp.test", "AdminPass123!");
        createUser(adminToken, "Emp Att", "att@readynestcorp.test", Role.EMPLOYEE);
        String empToken = login("att@readynestcorp.test", "Password123!");

        // Check-out before check-in fails
        mockMvc.perform(post("/api/attendance/check-out")
                        .header("Authorization", "Bearer " + empToken))
                .andExpect(status().isBadRequest());

        // First check-in succeeds
        mockMvc.perform(post("/api/attendance/check-in")
                        .header("Authorization", "Bearer " + empToken))
                .andExpect(status().isCreated());

        // Second check-in same day blocked
        mockMvc.perform(post("/api/attendance/check-in")
                        .header("Authorization", "Bearer " + empToken))
                .andExpect(status().isConflict());

        // Check-out succeeds
        mockMvc.perform(post("/api/attendance/check-out")
                        .header("Authorization", "Bearer " + empToken))
                .andExpect(status().isOk());

        // Second check-out blocked
        mockMvc.perform(post("/api/attendance/check-out")
                        .header("Authorization", "Bearer " + empToken))
                .andExpect(status().isConflict());

        // Employee cannot read all attendance
        mockMvc.perform(get("/api/attendance")
                        .header("Authorization", "Bearer " + empToken))
                .andExpect(status().isForbidden());
    }

    @Test
    void leaveBlocksPastOverlappingAndSelfApprovalAndEnforcesTeamScope() throws Exception {
        String adminToken = login("admin@readynestcorp.test", "AdminPass123!");
        long mgr1Id = createUser(adminToken, "Mgr A", "mgra@readynestcorp.test", Role.MANAGER);
        createUser(adminToken, "Mgr B", "mgrb@readynestcorp.test", Role.MANAGER);
        long empId = createUser(adminToken, "Emp A", "empa@readynestcorp.test", Role.EMPLOYEE);

        mockMvc.perform(post("/api/teams")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Team Alpha","managerId":%d,"memberIds":[%d]}
                                """.formatted(mgr1Id, empId)))
                .andExpect(status().isCreated());

        String empToken = login("empa@readynestcorp.test", "Password123!");
        String mgrAToken = login("mgra@readynestcorp.test", "Password123!");
        String mgrBToken = login("mgrb@readynestcorp.test", "Password123!");

        LocalDate today = LocalDate.now(ZoneId.of("Asia/Kolkata"));
        LocalDate yesterday = today.minusDays(1);
        LocalDate nextWeek = today.plusDays(7);

        // Past date blocked
        mockMvc.perform(post("/api/leaves")
                        .header("Authorization", "Bearer " + empToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"leaveType":"CASUAL","startDate":"%s","endDate":"%s","reason":"Past leave test"}
                                """.formatted(yesterday, today)))
                .andExpect(status().isBadRequest());

        // Valid future leave
        MvcResult leaveRes = mockMvc.perform(post("/api/leaves")
                        .header("Authorization", "Bearer " + empToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"leaveType":"ANNUAL","startDate":"%s","endDate":"%s","reason":"Family vacation"}
                                """.formatted(nextWeek, nextWeek.plusDays(2))))
                .andExpect(status().isCreated())
                .andReturn();
        long leaveId = objectMapper.readTree(leaveRes.getResponse().getContentAsString()).get("id").asLong();

        // Overlapping leave blocked
        mockMvc.perform(post("/api/leaves")
                        .header("Authorization", "Bearer " + empToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"leaveType":"SICK","startDate":"%s","endDate":"%s","reason":"Overlap check"}
                                """.formatted(nextWeek.plusDays(1), nextWeek.plusDays(3))))
                .andExpect(status().isConflict());

        // Mgr B (not their manager) cannot approve
        mockMvc.perform(patch("/api/leaves/" + leaveId + "/decide")
                        .header("Authorization", "Bearer " + mgrBToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"APPROVED\"}"))
                .andExpect(status().isForbidden());

        // Mgr A (their manager) can approve
        mockMvc.perform(patch("/api/leaves/" + leaveId + "/decide")
                        .header("Authorization", "Bearer " + mgrAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"APPROVED\",\"reviewComment\":\"Approved\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("APPROVED"));

        // Manager cannot approve their own leave
        MvcResult mgrLeaveRes = mockMvc.perform(post("/api/leaves")
                        .header("Authorization", "Bearer " + mgrAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"leaveType":"CASUAL","startDate":"%s","endDate":"%s","reason":"Personal errand"}
                                """.formatted(nextWeek.plusDays(5), nextWeek.plusDays(5))))
                .andExpect(status().isCreated())
                .andReturn();
        long mgrLeaveId = objectMapper.readTree(mgrLeaveRes.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(patch("/api/leaves/" + mgrLeaveId + "/decide")
                        .header("Authorization", "Bearer " + mgrAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"APPROVED\"}"))
                .andExpect(status().isForbidden());

        // Admin can approve manager's leave
        mockMvc.perform(patch("/api/leaves/" + mgrLeaveId + "/decide")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"APPROVED\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("APPROVED"));
    }
}

