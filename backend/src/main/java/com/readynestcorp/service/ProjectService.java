package com.readynestcorp.service;

import com.readynestcorp.dto.CompanyDtos.ProjectRequest;
import com.readynestcorp.dto.CompanyDtos.ProjectResponse;
import com.readynestcorp.entity.Project;
import com.readynestcorp.entity.ProjectStatus;
import com.readynestcorp.entity.Role;
import com.readynestcorp.entity.Team;
import com.readynestcorp.entity.User;
import com.readynestcorp.repository.ProjectRepository;
import com.readynestcorp.repository.TeamRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class ProjectService {

    private final ProjectRepository projectRepository;
    private final TeamRepository teamRepository;

    public ProjectService(ProjectRepository projectRepository, TeamRepository teamRepository) {
        this.projectRepository = projectRepository;
        this.teamRepository = teamRepository;
    }

    @Transactional(readOnly = true)
    public List<ProjectResponse> listProjects(User actor) {
        List<Project> projects = actor.getRole() == Role.ADMIN
                ? projectRepository.findAllByOrderByCreatedAtDesc()
                : projectRepository.findAccessibleByUser(actor.getId());
        return projects.stream().map(ProjectResponse::from).toList();
    }

    @Transactional
    public ProjectResponse createProject(ProjectRequest req, User actor) {
        Team team = teamRepository.findById(req.teamId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Team not found"));
        enforceTeamWriteAccess(actor, team);

        Project project = new Project();
        project.setName(req.name().trim());
        project.setDescription(req.description() != null ? req.description().trim() : null);
        project.setStatus(req.status() != null ? req.status() : ProjectStatus.PLANNING);
        project.setTeam(team);
        project.setDeadline(req.deadline());
        return ProjectResponse.from(projectRepository.save(project));
    }

    @Transactional
    public ProjectResponse updateProject(Long id, ProjectRequest req, User actor) {
        Project project = projectRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Project not found"));
        enforceTeamWriteAccess(actor, project.getTeam());

        Team targetTeam = teamRepository.findById(req.teamId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Team not found"));
        enforceTeamWriteAccess(actor, targetTeam);

        project.setName(req.name().trim());
        project.setDescription(req.description() != null ? req.description().trim() : null);
        if (req.status() != null) {
            project.setStatus(req.status());
        }
        project.setTeam(targetTeam);
        project.setDeadline(req.deadline());
        return ProjectResponse.from(projectRepository.save(project));
    }

    @Transactional
    public void deleteProject(Long id, User actor) {
        Project project = projectRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Project not found"));
        enforceTeamWriteAccess(actor, project.getTeam());
        projectRepository.delete(project);
        projectRepository.flush();
    }

    private void enforceTeamWriteAccess(User actor, Team team) {
        if (actor.getRole() == Role.ADMIN) return;
        if (actor.getRole() == Role.MANAGER
                && team.getManager() != null
                && team.getManager().getId().equals(actor.getId())) {
            return;
        }
        throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only manage projects for your own teams");
    }
}

