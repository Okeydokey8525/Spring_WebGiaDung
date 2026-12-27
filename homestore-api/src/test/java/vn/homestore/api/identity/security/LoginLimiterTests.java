package vn.homestore.api.identity.security;

import org.junit.jupiter.api.Test;
import vn.homestore.api.common.error.TooManyAttemptsException;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class LoginLimiterTests {

    private static final String EMAIL = "lan@example.com";

    private Instant now = Instant.parse("2026-12-26T01:00:00Z");
    private final LoginLimiter limiter = new LoginLimiter(new Clock() {
        @Override
        public ZoneId getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(ZoneId zone) {
            return this;
        }

        @Override
        public Instant instant() {
            return now;
        }
    });

    @Test
    void shouldStopTheSixthWrongPasswordThenAllowAgainAfterTheWait() {
        wrongPasswords(LoginLimiter.MAX_WRONG);
        now = now.plus(Duration.ofMinutes(5));
        assertThatThrownBy(() -> limiter.startAttempt(EMAIL))
                .isInstanceOf(TooManyAttemptsException.class).hasMessageContaining("Đợi 10 phút");

        now = now.plus(Duration.ofMinutes(10));
        assertThatCode(() -> limiter.startAttempt(EMAIL)).doesNotThrowAnyException();
    }

    @Test
    void shouldNotKeepSomeoneOutLongerForTryingWhileWaiting() {
        wrongPasswords(LoginLimiter.MAX_WRONG);
        now = now.plus(Duration.ofMinutes(14));
        assertThatThrownBy(() -> limiter.startAttempt(EMAIL)).isInstanceOf(TooManyAttemptsException.class);
        now = now.plus(Duration.ofMinutes(1));
        assertThatCode(() -> limiter.startAttempt(EMAIL)).doesNotThrowAnyException();
    }

    @Test
    void shouldForgetAfterTheRightPasswordAndCountEachEmailAlone() {
        wrongPasswords(LoginLimiter.MAX_WRONG);
        assertThatCode(() -> limiter.startAttempt("hoa@example.com")).doesNotThrowAnyException();
        limiter.forget(EMAIL);
        assertThatCode(() -> limiter.startAttempt(EMAIL)).doesNotThrowAnyException();
    }

    private void wrongPasswords(int count) {
        for (int i = 0; i < count; i++) {
            limiter.startAttempt(EMAIL);
        }
    }
}
