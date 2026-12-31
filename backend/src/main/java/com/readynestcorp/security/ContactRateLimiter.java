package com.readynestcorp.security;

import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class ContactRateLimiter {

    private static final int MAX_REQUESTS = 5;
    private static final long WINDOW_SECONDS = 900; // 15 minutes

    private static final class Window {
        int count;
        Instant start;

        Window(int count, Instant start) {
            this.count = count;
            this.start = start;
        }
    }

    private final Map<String, Window> windows = new ConcurrentHashMap<>();

    public boolean allowRequest(String ipKey) {
        Instant now = Instant.now();
        Window updated = windows.compute(ipKey, (k, existing) -> {
            if (existing == null || now.isAfter(existing.start.plusSeconds(WINDOW_SECONDS))) {
                return new Window(1, now);
            }
            existing.count += 1;
            return existing;
        });
        return updated.count <= MAX_REQUESTS;
    }
}

