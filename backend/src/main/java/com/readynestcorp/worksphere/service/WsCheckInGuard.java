package com.readynestcorp.worksphere.service;

import com.readynestcorp.entity.User;
import com.readynestcorp.service.AttendanceService;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

@Component
public class WsCheckInGuard {

    private final AttendanceService attendanceService;

    public WsCheckInGuard(AttendanceService attendanceService) {
        this.attendanceService = attendanceService;
    }

    public void requireCheckedIn(User actor) {
        if (!attendanceService.hasCheckedInToday(actor.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Please check in for today before opening WorkSphere"
            );
        }
    }
}

