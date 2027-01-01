package com.readynestcorp.worksphere.service;

import com.readynestcorp.entity.Role;
import com.readynestcorp.entity.Team;
import com.readynestcorp.entity.User;
import com.readynestcorp.worksphere.dto.WorkSphereDtos.WsKudosRequest;
import com.readynestcorp.worksphere.dto.WorkSphereDtos.WsKudosResponse;
import com.readynestcorp.worksphere.entity.WsKudos;
import com.readynestcorp.worksphere.entity.WsTask;
import com.readynestcorp.worksphere.entity.WsTaskStatus;
import com.readynestcorp.worksphere.repository.WsKudosRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class WsKudosService {

    private final WsKudosRepository kudosRepository;
    private final WsTaskService taskService;

    public WsKudosService(WsKudosRepository kudosRepository, WsTaskService taskService) {
        this.kudosRepository = kudosRepository;
        this.taskService = taskService;
    }

    @Transactional
    public WsKudosResponse send(WsKudosRequest request, User sender) {
        if (sender.getRole() != Role.MANAGER && sender.getRole() != Role.ADMIN) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only managers or admins can send kudos");
        }

        WsTask task = taskService.getEntityById(request.taskId());
        Team team = task.getProject().getTeam();
        if (sender.getRole() == Role.MANAGER
                && (team.getManager() == null || !team.getManager().getId().equals(sender.getId()))) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only send kudos for tasks in your own projects");
        }
        if (task.getStatus() != WsTaskStatus.DONE) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Kudos can only be sent for completed tasks");
        }
        if (task.getAssignedTo() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cannot send kudos for an unassigned task");
        }
        if (task.getAssignedTo().getId().equals(sender.getId())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "You cannot send kudos to yourself");
        }
        if (kudosRepository.existsByTask_Id(task.getId())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Kudos has already been sent for this task");
        }

        WsKudos kudos = new WsKudos();
        kudos.setTask(task);
        kudos.setSender(sender);
        kudos.setRecipient(task.getAssignedTo());
        kudos.setMessage(request.message().trim());
        return WsKudosResponse.from(kudosRepository.save(kudos));
    }

    @Transactional(readOnly = true)
    public List<WsKudosResponse> getReceived(User user) {
        return kudosRepository.findByRecipient_IdOrderByCreatedAtDesc(user.getId()).stream()
                .map(WsKudosResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<WsKudosResponse> getSent(User user) {
        return kudosRepository.findBySender_IdOrderByCreatedAtDesc(user.getId()).stream()
                .map(WsKudosResponse::from)
                .toList();
    }
}

