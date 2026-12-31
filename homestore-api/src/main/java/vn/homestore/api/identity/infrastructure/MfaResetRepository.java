package vn.homestore.api.identity.infrastructure;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;

@Repository
public class MfaResetRepository {
    private final JdbcTemplate jdbc;

    public record Event(String reference, String state, Instant issuedAt, Instant completedAt) {}

    public MfaResetRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public Long findActive(long userId, int version, byte[] digest) {
        return jdbc.query("""
                SELECT id FROM dbo.staff_mfa_reset
                WHERE user_id = ? AND credentials_version = ? AND code_digest = ?
                  AND completed_at IS NULL AND revoked_at IS NULL AND expires_at > SYSUTCDATETIME()
                """, (row, index) -> row.getLong("id"), userId, version, digest)
                .stream().findFirst().orElse(null);
    }

    public boolean complete(long resetId, long userId, int version) {
        return jdbc.update("""
                UPDATE dbo.staff_mfa_reset SET completed_at = SYSUTCDATETIME()
                WHERE id = ? AND user_id = ? AND credentials_version = ?
                  AND completed_at IS NULL AND revoked_at IS NULL AND expires_at > SYSUTCDATETIME()
                """, resetId, userId, version) == 1;
    }

    public List<Event> history(long userId, int currentVersion) {
        return jdbc.query("""
                SELECT TOP (10) case_ref, issued_at, completed_at,
                    CASE WHEN completed_at IS NOT NULL THEN 'COMPLETED'
                         WHEN revoked_at IS NOT NULL THEN 'REVOKED'
                         WHEN expires_at <= SYSUTCDATETIME() THEN 'EXPIRED'
                         WHEN credentials_version <> ? THEN 'REVOKED'
                         ELSE 'PENDING' END AS state
                FROM dbo.staff_mfa_reset WHERE user_id = ? ORDER BY id DESC
                """, (row, index) -> new Event(row.getString("case_ref"), row.getString("state"),
                utc(row, "issued_at"), utc(row, "completed_at")), currentVersion, userId);
    }

    private static Instant utc(ResultSet row, String column) throws SQLException {
        LocalDateTime date = row.getObject(column, LocalDateTime.class);
        return date == null ? null : date.toInstant(ZoneOffset.UTC);
    }
}
