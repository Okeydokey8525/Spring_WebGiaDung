package vn.homestore.api.identity.security;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;
import vn.homestore.api.common.error.TooManyAttemptsException;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Five wrong passwords for one email, then a wait. Counted by email and not by address, because behind the web server
 * every request comes from the same machine. Unknown emails count too, so the answer does not reveal who has an account.
 * Kept in memory: a restart forgets it, and a second API server would count on its own.
 */
@Component
public class LoginLimiter {

    static final int MAX_WRONG = 5;
    static final Duration WAIT = Duration.ofMinutes(15);
    private static final int MAX_EMAILS = 10_000;

    private record Attempts(int count, Instant forgottenAt) {
    }

    private final Clock clock;
    private final Map<String, Attempts> attempts = new LinkedHashMap<>(16, 0.75f, true) {
        @Override
        protected boolean removeEldestEntry(Map.Entry<String, Attempts> eldest) {
            return size() > MAX_EMAILS;
        }
    };

    @Autowired
    public LoginLimiter() {
        this(Clock.systemUTC());
    }

    LoginLimiter(Clock clock) {
        this.clock = clock;
    }

    /** Counts first and forgets on success, so many guesses sent at the same moment cannot slip through. */
    public synchronized void startAttempt(String email) {
        Instant now = clock.instant();
        Attempts before = attempts.get(email);
        if (before != null && !now.isBefore(before.forgottenAt())) {
            before = null;
        }
        if (before != null && before.count() >= MAX_WRONG) {
            long minutes = Math.max(1, (long) Math.ceil(Duration.between(now, before.forgottenAt()).toSeconds() / 60.0));
            throw new TooManyAttemptsException(
                    "Nhập sai mật khẩu nhiều lần quá. Đợi " + minutes + " phút rồi thử lại.");
        }
        attempts.put(email, new Attempts(before == null ? 1 : before.count() + 1, now.plus(WAIT)));
    }

    public synchronized void forget(String email) {
        attempts.remove(email);
    }
}
