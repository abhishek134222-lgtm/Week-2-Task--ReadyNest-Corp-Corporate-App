package com.readynestcorp;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.readynestcorp.entity.Role;
import com.readynestcorp.repository.*;
import com.readynestcorp.worksphere.repository.WsKudosRepository;
import com.readynestcorp.worksphere.repository.WsTaskRepository;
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

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
class WorkSpherePermissionTests {

    @Autowired private MockMvc mockMvc;
    @Autowired private UserRepository userRepository;
    @Autowired private TeamRepository teamRepository;
    @Autowired private ProjectRepository projectRepository;
    @Autowired private JobOpeningRepository jobOpeningRepository;
    @Autowired private AttendanceRepository attendanceRepository;
    @Autowired private WsTaskRepository wsTaskRepository;
    @Autowired private WsKudosRepository wsKudosRepository;

    private final ObjectMapper objectMapper = new ObjectMapper();

    @BeforeEach
    void cleanup() {
        wsKudosRepository.deleteAll();
        wsTaskRepository.deleteAll();
        projectRepository.deleteAll();
        teamRepository.deleteAll();
        attendanceRepository.deleteAll();
        userRepository.findAll().stream()
                .filter(u -> u.getRole() != Role.ADMIN)
                .forEach(u -> userRepository.deleteById(u.getId()));
    }

    private void checkIn(String token) throws Exception {
        mockMvc.perform(post("/api/attendance/check-in")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isCreated());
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
    void jobBootstrapIsRemoved() {
        assertThat(jobOpeningRepository.count()).isZero();
    }

    @Test
    void managerCannotManageUsersTeamsOrApprovalsAndStillSeesOwnTeamAssignees() throws Exception {
        String adminToken = login("admin@readynestcorp.test", "AdminPass123!");
        long mgrId = createUser(adminToken, "Mgr One", "mgrapprove@readynestcorp.test", Role.MANAGER);
        long empId = createUser(adminToken, "Active Emp", "activeemp@readynestcorp.test", Role.EMPLOYEE);

        MvcResult regRes = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"fullName":"Pending Emp","email":"pendingemp@readynestcorp.test","password":"Password123!"}
                                """))
                .andExpect(status().isCreated())
                .andReturn();
        long pendingEmpId = objectMapper.readTree(regRes.getResponse().getContentAsString()).get("id").asLong();

        MvcResult teamRes = mockMvc.perform(post("/api/teams")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Mgr Team","managerId":%d,"memberIds":[%d]}
                                """.formatted(mgrId, empId)))
                .andExpect(status().isCreated())
                .andReturn();
        long teamId = objectMapper.readTree(teamRes.getResponse().getContentAsString()).get("id").asLong();

        String mgrToken = login("mgrapprove@readynestcorp.test", "Password123!");

        // Manager gets 403 on all user & approval endpoints
        mockMvc.perform(get("/api/users").header("Authorization", "Bearer " + mgrToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/users/pending").header("Authorization", "Bearer " + mgrToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/users")
                        .header("Authorization", "Bearer " + mgrToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"fullName":"New","email":"newby@readynestcorp.test","password":"Password123!","role":"EMPLOYEE"}
                                """))
                .andExpect(status().isForbidden());
        mockMvc.perform(delete("/api/users/" + empId)
                        .header("Authorization", "Bearer " + mgrToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(patch("/api/users/" + pendingEmpId + "/approve")
                        .header("Authorization", "Bearer " + mgrToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(patch("/api/users/" + pendingEmpId + "/reject")
                        .header("Authorization", "Bearer " + mgrToken))
                .andExpect(status().isForbidden());

        // Manager gets 403 on creating, updating, or deleting teams
        mockMvc.perform(post("/api/teams")
                        .header("Authorization", "Bearer " + mgrToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Mgr Created","managerId":%d,"memberIds":[]}
                                """.formatted(mgrId)))
                .andExpect(status().isForbidden());
        mockMvc.perform(put("/api/teams/" + teamId)
                        .header("Authorization", "Bearer " + mgrToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Renamed","managerId":%d,"memberIds":[%d]}
                                """.formatted(mgrId, empId)))
                .andExpect(status().isForbidden());
        mockMvc.perform(delete("/api/teams/" + teamId)
                        .header("Authorization", "Bearer " + mgrToken))
                .andExpect(status().isForbidden());

        // Manager cannot access WorkSphere assignees until checked in
        mockMvc.perform(get("/api/worksphere/assignees")
                        .header("Authorization", "Bearer " + mgrToken))
                .andExpect(status().isForbidden());

        checkIn(mgrToken);

        // Manager can still view their own team members for assigning
        mockMvc.perform(get("/api/worksphere/assignees")
                        .header("Authorization", "Bearer " + mgrToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.id == " + empId + ")]").isNotEmpty());

        // Admin can still approve the pending employee
        mockMvc.perform(patch("/api/users/" + pendingEmpId + "/approve")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ACTIVE"));
    }

    @Test
    void teamManagerMustBeManagerAndMembersMustBeEmployees() throws Exception {
        String adminToken = login("admin@readynestcorp.test", "AdminPass123!");
        long adminId = userRepository.findByEmailIgnoreCase("admin@readynestcorp.test").orElseThrow().getId();
        long mgr1Id = createUser(adminToken, "Mgr One", "tmgr1@readynestcorp.test", Role.MANAGER);
        long mgr2Id = createUser(adminToken, "Mgr Two", "tmgr2@readynestcorp.test", Role.MANAGER);
        long empId = createUser(adminToken, "Emp One", "temp1@readynestcorp.test", Role.EMPLOYEE);

        // ADMIN cannot be team manager
        mockMvc.perform(post("/api/teams")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Bad Admin Mgr","managerId":%d,"memberIds":[%d]}
                                """.formatted(adminId, empId)))
                .andExpect(status().isBadRequest());

        // EMPLOYEE cannot be team manager
        mockMvc.perform(post("/api/teams")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Bad Emp Mgr","managerId":%d,"memberIds":[]}
                                """.formatted(empId)))
                .andExpect(status().isBadRequest());

        // MANAGER cannot be a team member
        mockMvc.perform(post("/api/teams")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Bad Mgr Member","managerId":%d,"memberIds":[%d]}
                                """.formatted(mgr1Id, mgr2Id)))
                .andExpect(status().isBadRequest());

        // Valid team: MANAGER as manager, EMPLOYEE as member
        mockMvc.perform(post("/api/teams")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Valid Team","managerId":%d,"memberIds":[%d]}
                                """.formatted(mgr1Id, empId)))
                .andExpect(status().isCreated());
    }

    @Test
    void blockedDeletesReturnConflict409() throws Exception {
        String adminToken = login("admin@readynestcorp.test", "AdminPass123!");
        long mgrId = createUser(adminToken, "Del Mgr", "delmgr@readynestcorp.test", Role.MANAGER);
        long empId = createUser(adminToken, "Del Emp", "delemp@readynestcorp.test", Role.EMPLOYEE);

        MvcResult teamRes = mockMvc.perform(post("/api/teams")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Protected Team","managerId":%d,"memberIds":[%d]}
                                """.formatted(mgrId, empId)))
                .andExpect(status().isCreated())
                .andReturn();
        long teamId = objectMapper.readTree(teamRes.getResponse().getContentAsString()).get("id").asLong();

        MvcResult projRes = mockMvc.perform(post("/api/projects")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Protected Project","teamId":%d,"status":"ACTIVE"}
                                """.formatted(teamId)))
                .andExpect(status().isCreated())
                .andReturn();
        long projectId = objectMapper.readTree(projRes.getResponse().getContentAsString()).get("id").asLong();

        // Deleting team with project returns 409
        mockMvc.perform(delete("/api/teams/" + teamId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isConflict());

        // Create task in project (check in first)
        checkIn(adminToken);
        mockMvc.perform(post("/api/worksphere/tasks")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title":"Blocking Task","priority":"HIGH","projectId":%d,"assignedToId":%d}
                                """.formatted(projectId, empId)))
                .andExpect(status().isCreated());

        // Deleting project with tasks returns 409
        mockMvc.perform(delete("/api/projects/" + projectId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isConflict());
    }

    @Test
    void worksphereTaskAndKudosPermissionsEnforced() throws Exception {
        // Unauthenticated blocked
        mockMvc.perform(get("/api/worksphere/tasks")).andExpect(status().isUnauthorized());

        String adminToken = login("admin@readynestcorp.test", "AdminPass123!");
        long mgr1Id = createUser(adminToken, "WS Mgr 1", "wsmgr1@readynestcorp.test", Role.MANAGER);
        createUser(adminToken, "WS Mgr 2", "wsmgr2@readynestcorp.test", Role.MANAGER);
        long emp1Id = createUser(adminToken, "WS Emp 1", "wsemp1@readynestcorp.test", Role.EMPLOYEE);
        long emp2Id = createUser(adminToken, "WS Emp 2", "wsemp2@readynestcorp.test", Role.EMPLOYEE);

        MvcResult teamRes = mockMvc.perform(post("/api/teams")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"WS Team","managerId":%d,"memberIds":[%d]}
                                """.formatted(mgr1Id, emp1Id)))
                .andExpect(status().isCreated())
                .andReturn();
        long teamId = objectMapper.readTree(teamRes.getResponse().getContentAsString()).get("id").asLong();

        MvcResult projRes = mockMvc.perform(post("/api/projects")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"WS Project","teamId":%d,"status":"ACTIVE"}
                                """.formatted(teamId)))
                .andExpect(status().isCreated())
                .andReturn();
        long projectId = objectMapper.readTree(projRes.getResponse().getContentAsString()).get("id").asLong();

        String mgr1Token = login("wsmgr1@readynestcorp.test", "Password123!");
        String mgr2Token = login("wsmgr2@readynestcorp.test", "Password123!");
        String emp1Token = login("wsemp1@readynestcorp.test", "Password123!");

        checkIn(mgr1Token);
        checkIn(mgr2Token);
        checkIn(emp1Token);

        LocalDate today = LocalDate.now(ZoneId.of("Asia/Kolkata"));
        LocalDate tomorrow = today.plusDays(1);
        LocalDate yesterday = today.minusDays(1);

        // Employee cannot create tasks or view workload
        mockMvc.perform(post("/api/worksphere/tasks")
                        .header("Authorization", "Bearer " + emp1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title":"Nope","priority":"LOW","projectId":%d}
                                """.formatted(projectId)))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/worksphere/workload")
                        .header("Authorization", "Bearer " + emp1Token))
                .andExpect(status().isForbidden());

        // Mgr2 cannot create task in Mgr1's project
        mockMvc.perform(post("/api/worksphere/tasks")
                        .header("Authorization", "Bearer " + mgr2Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title":"Cross team","priority":"LOW","projectId":%d}
                                """.formatted(projectId)))
                .andExpect(status().isForbidden());

        // Past due date rejected
        mockMvc.perform(post("/api/worksphere/tasks")
                        .header("Authorization", "Bearer " + mgr1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title":"Past due","priority":"LOW","projectId":%d,"dueDate":"%s"}
                                """.formatted(projectId, yesterday)))
                .andExpect(status().isBadRequest());

        // Out-of-team assignee rejected
        mockMvc.perform(post("/api/worksphere/tasks")
                        .header("Authorization", "Bearer " + mgr1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title":"Wrong assignee","priority":"LOW","projectId":%d,"assignedToId":%d}
                                """.formatted(projectId, emp2Id)))
                .andExpect(status().isBadRequest());

        // Valid task created by Mgr1 assigned to Emp1
        MvcResult taskRes = mockMvc.perform(post("/api/worksphere/tasks")
                        .header("Authorization", "Bearer " + mgr1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title":"Ship feature","priority":"HIGH","projectId":%d,"assignedToId":%d,"dueDate":"%s"}
                                """.formatted(projectId, emp1Id, tomorrow)))
                .andExpect(status().isCreated())
                .andReturn();
        long taskId = objectMapper.readTree(taskRes.getResponse().getContentAsString()).get("id").asLong();

        // Manager cannot change status of a task assigned to Emp1
        mockMvc.perform(patch("/api/worksphere/tasks/" + taskId + "/status")
                        .header("Authorization", "Bearer " + mgr1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"DONE\"}"))
                .andExpect(status().isForbidden());

        // Kudos before DONE rejected
        mockMvc.perform(post("/api/worksphere/kudos")
                        .header("Authorization", "Bearer " + mgr1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"taskId":%d,"message":"Early kudos"}
                                """.formatted(taskId)))
                .andExpect(status().isBadRequest());

        // Emp1 marks task DONE
        mockMvc.perform(patch("/api/worksphere/tasks/" + taskId + "/status")
                        .header("Authorization", "Bearer " + emp1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"DONE\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("DONE"))
                .andExpect(jsonPath("$.completedAt").isNotEmpty());

        // Completed task cannot be deleted
        mockMvc.perform(delete("/api/worksphere/tasks/" + taskId)
                        .header("Authorization", "Bearer " + mgr1Token))
                .andExpect(status().isConflict());

        // Mgr1 sends kudos; duplicate kudos returns 409; Emp1 cannot send kudos
        mockMvc.perform(post("/api/worksphere/kudos")
                        .header("Authorization", "Bearer " + emp1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"taskId":%d,"message":"Self kudos"}
                                """.formatted(taskId)))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/worksphere/kudos")
                        .header("Authorization", "Bearer " + mgr1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"taskId":%d,"message":"Awesome work!"}
                                """.formatted(taskId)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.recipientId").value(emp1Id));

        mockMvc.perform(post("/api/worksphere/kudos")
                        .header("Authorization", "Bearer " + mgr1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"taskId":%d,"message":"Duplicate kudos"}
                                """.formatted(taskId)))
                .andExpect(status().isConflict());

        // History shows 1 completed, 1 onTime
        mockMvc.perform(get("/api/worksphere/tasks/history")
                        .header("Authorization", "Bearer " + mgr1Token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.completed").value(1))
                .andExpect(jsonPath("$.onTime").value(1))
                .andExpect(jsonPath("$.late").value(0));

        // Emp1 sees received kudos
        mockMvc.perform(get("/api/worksphere/kudos/received")
                        .header("Authorization", "Bearer " + emp1Token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].message").value("Awesome work!"));
    }

    @Test
    void xForwardedForIsIgnoredByContactRateLimiter() throws Exception {
        for (int i = 0; i < 5; i++) {
            mockMvc.perform(post("/api/public/contact")
                            .header("X-Forwarded-For", "10.1.1." + i)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                    {"name":"Spoof","email":"spoof@example.com","subject":"Rate Limit","message":"Testing that X-Forwarded-For is ignored."}
                                    """))
                    .andExpect(status().isCreated());
        }

        // Different X-Forwarded-For must still be rate limited by remoteAddr
        mockMvc.perform(post("/api/public/contact")
                        .header("X-Forwarded-For", "10.9.9.9")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Spoof","email":"spoof@example.com","subject":"Rate Limit","message":"Testing that X-Forwarded-For is ignored."}
                                """))
                .andExpect(status().isTooManyRequests());
    }
}

