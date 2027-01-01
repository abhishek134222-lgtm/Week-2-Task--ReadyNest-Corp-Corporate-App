package com.readynestcorp.service;

import com.readynestcorp.dto.CompanyDtos.LeaveCreateRequest;
import com.readynestcorp.dto.CompanyDtos.LeaveDecisionRequest;
import com.readynestcorp.dto.CompanyDtos.LeaveResponse;
import com.readynestcorp.entity.LeaveRequest;
import com.readynestcorp.entity.LeaveStatus;
import com.readynestcorp.entity.Role;
import com.readynestcorp.entity.User;
import com.readynestcorp.repository.LeaveRequestRepository;
import com.readynestcorp.repository.TeamRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

@Service
public class LeaveService {

    private final LeaveRequestRepository leaveRequestRepository;
    private final TeamRepository teamRepository;

    public LeaveService(LeaveRequestRepository leaveRequestRepository, TeamRepository teamRepository) {
        this.leaveRequestRepository = leaveRequestRepository;
        this.teamRepository = teamRepository;
    }

    @Transactional
    public LeaveResponse createLeave(User actor, LeaveCreateRequest req) {
        if (actor.getRole() == Role.ADMIN) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Administrators cannot submit leave requests");
        }
        LocalDate today = LocalDate.now(AttendanceService.IST);
        if (req.startDate().isBefore(today)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Leave start date cannot be in the past");
        }
        if (req.endDate().isBefore(req.startDate())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Leave end date cannot be before start date");
        }
        boolean overlaps = leaveRequestRepository.existsOverlapping(
                actor.getId(),
                List.of(LeaveStatus.PENDING, LeaveStatus.APPROVED),
                req.startDate(),
                req.endDate()
        );
        if (overlaps) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Leave dates overlap with an existing pending or approved request");
        }

        LeaveRequest leave = new LeaveRequest();
        leave.setUser(actor);
        leave.setLeaveType(req.leaveType());
        leave.setStartDate(req.startDate());
        leave.setEndDate(req.endDate());
        leave.setReason(req.reason().trim());
        leave.setStatus(LeaveStatus.PENDING);
        return LeaveResponse.from(leaveRequestRepository.save(leave));
    }

    @Transactional(readOnly = true)
    public List<LeaveResponse> myLeaves(User actor) {
        return leaveRequestRepository.findByUserIdOrderByCreatedAtDesc(actor.getId()).stream()
                .map(LeaveResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<LeaveResponse> teamOrAllLeaves(User actor) {
        if (actor.getRole() == Role.ADMIN) {
            return leaveRequestRepository.findAllByOrderByCreatedAtDesc().stream()
                    .map(LeaveResponse::from)
                    .toList();
        }
        if (actor.getRole() == Role.MANAGER) {
            return leaveRequestRepository.findForManager(actor.getId()).stream()
                    .map(LeaveResponse::from)
                    .toList();
        }
        throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied");
    }

    @Transactional
    public LeaveResponse decideLeave(Long id, LeaveDecisionRequest req, User actor) {
        if (req.status() != LeaveStatus.APPROVED && req.status() != LeaveStatus.REJECTED) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Decision must be APPROVED or REJECTED");
        }
        LeaveRequest leave = leaveRequestRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Leave request not found"));

        if (leave.getUser().getId().equals(actor.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You cannot approve or reject your own leave request");
        }

        if (actor.getRole() == Role.EMPLOYEE) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Employees cannot decide leave requests");
        }

        if (actor.getRole() == Role.MANAGER) {
            boolean inTeam = teamRepository.isUserInManagersTeam(actor.getId(), leave.getUser().getId());
            if (!inTeam) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Managers can only decide leave requests for their own team members");
            }
        }

        if (leave.getStatus() != LeaveStatus.PENDING) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only pending leave requests can be decided");
        }

        leave.setStatus(req.status());
        leave.setReviewedBy(actor);
        leave.setReviewComment(req.reviewComment() != null ? req.reviewComment().trim() : null);
        leave.setReviewedAt(Instant.now());
        return LeaveResponse.from(leaveRequestRepository.save(leave));
    }

    @Transactional
    public void cancelLeave(Long id, User actor) {
        LeaveRequest leave = leaveRequestRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Leave request not found"));

        boolean isOwner = leave.getUser().getId().equals(actor.getId());
        if (!isOwner && actor.getRole() != Role.ADMIN) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only cancel your own leave request");
        }
        if (leave.getStatus() != LeaveStatus.PENDING && actor.getRole() != Role.ADMIN) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only pending leave requests can be cancelled");
        }
        leaveRequestRepository.delete(leave);
    }
}

