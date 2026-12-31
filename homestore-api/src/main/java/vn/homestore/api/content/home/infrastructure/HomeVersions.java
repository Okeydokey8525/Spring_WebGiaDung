package vn.homestore.api.content.home.infrastructure;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;
import vn.homestore.api.common.error.ResourceNotFoundException;
import vn.homestore.api.content.home.api.SaveHomeRequest;

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;

@Repository
public class HomeVersions {
    private final JdbcTemplate jdbc;
    private final ObjectMapper json;

    public HomeVersions(JdbcTemplate jdbc, ObjectMapper json) {
        this.jdbc = jdbc;
        this.json = json;
    }

    /** Serialize publication, including the snapshot of the layout that was live before it. */
    public void lockPublication() {
        jdbc.queryForObject("SELECT COUNT(*) FROM dbo.home_layout_versions WITH (TABLOCKX, HOLDLOCK)", Long.class);
    }

    public void record(SaveHomeRequest request) {
        jdbc.update("INSERT INTO dbo.home_layout_versions(layout_json) VALUES (?)", json.writeValueAsString(request));
        jdbc.update("""
                DELETE FROM dbo.home_layout_versions WHERE draft_owner IS NULL AND id NOT IN (
                    SELECT TOP (20) id FROM dbo.home_layout_versions WHERE draft_owner IS NULL ORDER BY id DESC
                )
                """);
    }

    public SaveHomeRequest draft(long user) {
        return read("draft_owner = ?", user).stream().findFirst().orElse(null);
    }

    @Transactional
    public void saveDraft(long user, SaveHomeRequest request) {
        jdbc.update("""
                MERGE dbo.home_layout_versions WITH (HOLDLOCK) AS target
                USING (VALUES (?, ?)) AS source(draft_owner, layout_json)
                ON target.draft_owner = source.draft_owner
                WHEN MATCHED THEN UPDATE SET layout_json = source.layout_json, saved_at = SYSUTCDATETIME()
                WHEN NOT MATCHED THEN INSERT(draft_owner, layout_json) VALUES (source.draft_owner, source.layout_json);
                """, user, json.writeValueAsString(request));
    }

    public List<Summary> list() {
        return jdbc.query("""
                SELECT id, saved_at FROM dbo.home_layout_versions WHERE draft_owner IS NULL ORDER BY id DESC
                """, (row, index) -> new Summary(row.getLong("id"),
                row.getObject("saved_at", LocalDateTime.class).toInstant(ZoneOffset.UTC)));
    }

    public SaveHomeRequest version(long id) {
        return read("draft_owner IS NULL AND id = ?", id).stream().findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy bản đã áp dụng."));
    }

    private List<SaveHomeRequest> read(String filter, long id) {
        return jdbc.query("SELECT layout_json FROM dbo.home_layout_versions WHERE " + filter,
                (row, index) -> json.readValue(row.getString("layout_json"), SaveHomeRequest.class), id);
    }

    public record Summary(long id, Instant savedAt) {}
}
