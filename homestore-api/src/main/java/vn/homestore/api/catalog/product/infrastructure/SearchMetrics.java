package vn.homestore.api.catalog.product.infrastructure;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;

@Repository
public class SearchMetrics {
    private static final Pattern TERM = Pattern.compile("[\\p{L}0-9]+(?:[ .-][\\p{L}0-9]+)*");
    private static final Pattern PRIVATE = Pattern.compile("(?:[0-9][ .-]*){6}|(?:^| )(?:sdt|email|gmail|zalo|dia chi|địa chỉ)(?: |$)");

    public enum Event { SEARCH, NO_RESULTS, OPEN, ADD }
    public record Row(String term, long searches, long misses, long opens, long adds) {}

    private final JdbcTemplate jdbc;

    public SearchMetrics(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public void record(String input, Event event, LocalDate day) {
        String term = input.strip().toLowerCase(Locale.ROOT).replaceAll("\\s+", " ");
        if (term.length() < 2 || !TERM.matcher(term).matches() || PRIVATE.matcher(term).find()
                || term.codePoints().noneMatch(Character::isLetter)) return;
        int search = event == Event.SEARCH || event == Event.NO_RESULTS ? 1 : 0;
        int miss = event == Event.NO_RESULTS ? 1 : 0;
        int open = event == Event.OPEN ? 1 : 0;
        int add = event == Event.ADD ? 1 : 0;
        jdbc.update("""
                MERGE dbo.catalog_search_daily WITH (HOLDLOCK) AS target
                USING (VALUES (?, ?, ?, ?, ?, ?)) AS source(day, term, searches, misses, opens, adds)
                ON target.event_day = source.day AND target.term = source.term
                WHEN MATCHED THEN UPDATE SET searches = target.searches + source.searches,
                    misses = target.misses + source.misses, opens = target.opens + source.opens, adds = target.adds + source.adds
                WHEN NOT MATCHED THEN INSERT(event_day, term, searches, misses, opens, adds)
                    VALUES(source.day, source.term, source.searches, source.misses, source.opens, source.adds);
                """, day, term, search, miss, open, add);
    }

    public List<Row> report(int days, LocalDate today, boolean missesOnly) {
        return jdbc.query("""
                SELECT TOP (100) term, SUM(searches) AS searches, SUM(misses) AS misses,
                    SUM(opens) AS opens, SUM(adds) AS adds FROM dbo.catalog_search_daily
                WHERE event_day BETWEEN ? AND ?
                GROUP BY term
                HAVING SUM(searches) >= 2 AND (? = 0 OR SUM(misses) > 0)
                ORDER BY CASE WHEN ? = 1 THEN SUM(misses) ELSE SUM(searches) END DESC, term
                """, (row, index) -> new Row(row.getString("term"), row.getLong("searches"), row.getLong("misses"),
                row.getLong("opens"), row.getLong("adds")),
                today.minusDays(days - 1L), today, missesOnly ? 1 : 0, missesOnly ? 1 : 0);
    }
}
