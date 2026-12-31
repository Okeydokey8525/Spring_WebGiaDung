package vn.homestore.api.common.web;

import io.micrometer.core.instrument.MeterRegistry;
import org.springframework.stereotype.Component;
import vn.homestore.api.common.error.TooManyAttemptsException;

import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.Map;

/** A process-local backstop. The public proxy also needs shared limits. */
@Component
public class PublicRequestLimits {
    private static final long WINDOW_MS = Duration.ofMinutes(5).toMillis();
    private static final int MAX_KEYS = 20_000;
    private final Map<String, Window> windows = new LinkedHashMap<>(16, 0.75f, true);
    private final MeterRegistry metrics;

    private record Window(long endsAt, int count) {}

    public PublicRequestLimits(MeterRegistry metrics) {
        this.metrics = metrics;
    }

    public void use(String purpose, String key, int maxRequests) {
        if (!tryUse(purpose, key, maxRequests)) {
            throw new TooManyAttemptsException("Có nhiều yêu cầu trong thời gian ngắn. Vui lòng thử lại sau ít phút.");
        }
    }

    public synchronized boolean tryUse(String purpose, String key, int maxRequests) {
        long now = System.currentTimeMillis();
        String scope = purpose + ':' + key;
        Window current = windows.get(scope);
        if (current == null || now >= current.endsAt()) {
            if (current == null && windows.size() >= MAX_KEYS) {
                windows.remove(windows.keySet().iterator().next());
            }
            windows.put(scope, new Window(now + WINDOW_MS, 1));
        } else {
            if (current.count() >= maxRequests) {
                metrics.counter("homestore.security.rate_limited", "purpose", purpose).increment();
                return false;
            }
            windows.put(scope, new Window(current.endsAt(), current.count() + 1));
        }
        return true;
    }
}
