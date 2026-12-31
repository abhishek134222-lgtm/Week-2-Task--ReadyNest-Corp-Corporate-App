package com.readynestcorp.security;

import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class LoginRateLimiter {

    private static final int MAX_ATTEMPTS = 5;
    private static final long WINDOW_SECONDS = 900; // 15 minutes

    private static final class AttemptWindow {
        int count;
        Instant windowStart;

        AttemptWindow(int count, Instant windowStart) {
            this.count = count;
            this.windowStart = windowStart;
        }
    }

    private final Map<String, AttemptWindow> attempts = new ConcurrentHashMap<>();

    public boolean isBlocked(String key) {
        AttemptWindow window = attempts.get(key);
        if (window == null) {
            return false;
        }
        Instant now = Instant.now();
        if (now.isAfter(window.windowStart.plusSeconds(WINDOW_SECONDS))) {
            attempts.remove(key);
            return false;
        }
        return window.count >= MAX_ATTEMPTS;
    }

    public void recordFailure(String key) {
        Instant now = Instant.now();
        attempts.compute(key, (k, existing) -> {
            if (existing == null || now.isAfter(existing.windowStart.plusSeconds(WINDOW_SECONDS))) {
                return new AttemptWindow(1, now);
            }
            existing.count += 1;
            return existing;
        });
    }

    public void reset(String key) {
        attempts.remove(key);
    }
}

