package com.readynestcorp.service;

import com.readynestcorp.dto.CompanyDtos.TeamRequest;
import com.readynestcorp.dto.CompanyDtos.TeamResponse;
import com.readynestcorp.entity.Role;
import com.readynestcorp.entity.Team;
import com.readynestcorp.entity.User;
import com.readynestcorp.repository.TeamRepository;
import com.readynestcorp.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Service
public class TeamService {

    private final TeamRepository teamRepository;
    private final UserRepository userRepository;

    public TeamService(TeamRepository teamRepository, UserRepository userRepository) {
        this.teamRepository = teamRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public List<TeamResponse> listTeams(User actor) {
        List<Team> teams = actor.getRole() == Role.ADMIN
                ? teamRepository.findAll()
                : teamRepository.findByManagerIdOrMemberId(actor.getId());
        return teams.stream().map(TeamResponse::from).toList();
    }

    @Transactional
    public TeamResponse createTeam(TeamRequest req) {
        if (teamRepository.existsByNameIgnoreCase(req.name().trim())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A team with this name already exists");
        }
        Team team = new Team();
        team.setName(req.name().trim());
        team.setDescription(req.description() != null ? req.description().trim() : null);
        if (req.managerId() != null) {
            User manager = userRepository.findById(req.managerId())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Manager user not found"));
            if (manager.getRole() != Role.MANAGER) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Team manager must have MANAGER role");
            }
            team.setManager(manager);
        }
        if (req.memberIds() != null && !req.memberIds().isEmpty()) {
            team.setMembers(resolveAndValidateMembers(req.memberIds()));
        }
        return TeamResponse.from(teamRepository.save(team));
    }

    @Transactional
    public TeamResponse updateTeam(Long id, TeamRequest req, User actor) {
        Team team = teamRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Team not found"));

        if (actor.getRole() != Role.ADMIN) {
            if (actor.getRole() != Role.MANAGER
                    || team.getManager() == null
                    || !team.getManager().getId().equals(actor.getId())) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only manage your own teams");
            }
        }

        team.setName(req.name().trim());
        team.setDescription(req.description() != null ? req.description().trim() : null);

        if (actor.getRole() == Role.ADMIN) {
            if (req.managerId() != null) {
                User manager = userRepository.findById(req.managerId())
                        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Manager user not found"));
                if (manager.getRole() != Role.MANAGER) {
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Team manager must have MANAGER role");
                }
                team.setManager(manager);
            } else {
                team.setManager(null);
            }
        }

        if (req.memberIds() != null) {
            team.setMembers(resolveAndValidateMembers(req.memberIds()));
        }

        return TeamResponse.from(teamRepository.save(team));
    }

    @Transactional
    public void deleteTeam(Long id) {
        if (!teamRepository.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Team not found");
        }
        teamRepository.deleteById(id);
        teamRepository.flush();
    }

    private Set<User> resolveAndValidateMembers(Set<Long> memberIds) {
        List<User> found = userRepository.findAllById(memberIds);
        if (found.size() != memberIds.size()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "One or more team member users not found");
        }
        for (User member : found) {
            if (member.getRole() != Role.EMPLOYEE) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Team members must have EMPLOYEE role");
            }
        }
        return new HashSet<>(found);
    }
}

