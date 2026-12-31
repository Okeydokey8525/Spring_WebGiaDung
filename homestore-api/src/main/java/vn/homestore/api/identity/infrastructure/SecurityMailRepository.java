package vn.homestore.api.identity.infrastructure;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.Optional;
import java.util.UUID;

@Repository
public class SecurityMailRepository {
    public enum Event { RESET_ISSUED, RESET_COMPLETED, BACKUP_USED, ORDER_PLACED, ORDER_RECEIVED, TEST_ALERT }
    public record Notice(long id, String recipient, Event event, Instant occurredAt, int attempts, UUID lease,
                         String orderNumber, boolean smtpMailbox, Long orderId) {}

    private final JdbcTemplate jdbc;

    public SecurityMailRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public Instant verifiedAt(long accountId, String email) {
        return jdbc.query("SELECT verified_at FROM dbo.staff_security_email WHERE user_id = ? AND email = ?",
                (row, ignored) -> row.getObject("verified_at", LocalDateTime.class).toInstant(ZoneOffset.UTC), accountId, email)
                .stream().findFirst().orElse(null);
    }

    /** The caller locks the account, including the email it just verified. */
    public void markVerified(long accountId, String email) {
        if (jdbc.update("UPDATE dbo.staff_security_email SET email = ?, verified_at = SYSUTCDATETIME() WHERE user_id = ?",
                email, accountId) == 0) {
            jdbc.update("INSERT INTO dbo.staff_security_email(user_id, email) VALUES (?, ?)", accountId, email);
        }
    }

    public void backupUsed(long accountId, String email) {
        queueForVerifiedEmail(accountId, email, Event.BACKUP_USED);
    }

    public boolean queueForVerifiedEmail(long accountId, String email, Event event) {
        return jdbc.update("""
                INSERT INTO dbo.staff_security_mail (user_id, recipient, event_kind, occurred_at)
                SELECT user_id, email, ?, SYSUTCDATETIME()
                FROM dbo.staff_security_email WHERE user_id = ? AND email = ?
                """, event.name(), accountId, email) == 1;
    }

    public Optional<Notice> claim() {
        UUID lease = UUID.randomUUID();
        return jdbc.query("""
                WITH next_mail AS (
                    SELECT TOP (1) * FROM dbo.staff_security_mail WITH (UPDLOCK)
                    WHERE sent_at IS NULL AND available_at <= SYSUTCDATETIME()
                      AND (lease_until IS NULL OR lease_until <= SYSUTCDATETIME())
                    ORDER BY available_at, id
                )
                UPDATE next_mail SET lease_id = ?, lease_until = DATEADD(MINUTE, 3, SYSUTCDATETIME()), attempts = attempts + 1
                OUTPUT inserted.id, inserted.recipient, inserted.event_kind, inserted.occurred_at, inserted.attempts,
                       inserted.order_number, inserted.user_id, inserted.order_id
                """, (row, ignored) -> new Notice(row.getLong("id"), row.getString("recipient"),
                Event.valueOf(row.getString("event_kind")),
                row.getObject("occurred_at", LocalDateTime.class).toInstant(ZoneOffset.UTC), row.getInt("attempts"), lease,
                row.getString("order_number"), row.getObject("user_id") == null, row.getObject("order_id", Long.class)),
                lease.toString()).stream().findFirst();
    }

    public void markSent(Notice notice) {
        jdbc.update("""
                UPDATE dbo.staff_security_mail SET sent_at = SYSUTCDATETIME(), lease_until = NULL, lease_id = NULL
                WHERE id = ? AND lease_id = ? AND sent_at IS NULL
                """, notice.id(), notice.lease().toString());
    }

    public void retryLater(Notice notice, int seconds) {
        jdbc.update("""
                UPDATE dbo.staff_security_mail SET available_at = DATEADD(SECOND, ?, SYSUTCDATETIME()),
                    lease_until = NULL, lease_id = NULL
                WHERE id = ? AND lease_id = ? AND sent_at IS NULL
                """, seconds, notice.id(), notice.lease().toString());
    }
}
