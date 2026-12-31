package vn.homestore.api.identity.infrastructure;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public class MfaRecoveryRepository {
    private final JdbcTemplate jdbc;

    public MfaRecoveryRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public int count(long userId) {
        return jdbc.queryForObject("SELECT COUNT(*) FROM dbo.staff_mfa_recovery WHERE user_id = ?", Integer.class, userId);
    }

    public void replace(long userId, List<byte[]> digests) {
        jdbc.update("DELETE FROM dbo.staff_mfa_recovery WHERE user_id = ?", userId);
        jdbc.batchUpdate("INSERT INTO dbo.staff_mfa_recovery(user_id, code_digest) VALUES (?, ?)",
                digests.stream().map(digest -> new Object[] { userId, digest }).toList());
    }

    public boolean consume(long userId, byte[] digest) {
        return jdbc.update("DELETE FROM dbo.staff_mfa_recovery WHERE user_id = ? AND code_digest = ?", userId, digest) == 1;
    }
}
