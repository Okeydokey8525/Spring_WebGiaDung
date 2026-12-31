package vn.homestore.api.catalog.product.infrastructure;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public class ProductViewRepository {
    public record Ranked(long id, String name, String slug, long views, long total) {}

    private final NamedParameterJdbcTemplate jdbc;

    public ProductViewRepository(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /** Does nothing for a product that is not on sale. HOLDLOCK keeps two first views of a day from both inserting. */
    public void count(String slug, LocalDate day, boolean fromSearch) {
        jdbc.update("""
                MERGE dbo.product_views WITH (HOLDLOCK) AS counted
                USING (SELECT id FROM dbo.products WHERE slug = :slug AND status = 'ACTIVE') AS product
                ON counted.product_id = product.id AND counted.viewed_on = :day
                WHEN MATCHED THEN UPDATE SET views = counted.views + 1, search_opens = counted.search_opens + :search
                WHEN NOT MATCHED THEN INSERT (product_id, viewed_on, views, search_opens)
                    VALUES (product.id, :day, 1, :search);
                """, new MapSqlParameterSource("slug", slug).addValue("day", day).addValue("search", fromSearch ? 1 : 0));
    }

    /** The window total covers the whole range, even when only the top rows are returned. */
    public List<Ranked> ranked(LocalDate from, LocalDate to, int limit) {
        return jdbc.query("""
                SELECT TOP (:limit) p.id, p.name, p.slug, SUM(CAST(v.views AS bigint)) AS views,
                       SUM(SUM(CAST(v.views AS bigint))) OVER () AS total
                FROM dbo.product_views v JOIN dbo.products p ON p.id = v.product_id
                WHERE v.viewed_on >= :from AND v.viewed_on < :to AND p.status = 'ACTIVE'
                GROUP BY p.id, p.name, p.slug
                ORDER BY views DESC, p.id
                """, new MapSqlParameterSource("from", from).addValue("to", to).addValue("limit", limit),
                (row, index) -> new Ranked(row.getLong("id"), row.getString("name"), row.getString("slug"),
                        row.getLong("views"), row.getLong("total")));
    }

    public List<Long> trending(LocalDate from, LocalDate today, int limit) {
        return jdbc.queryForList("""
                SELECT TOP (:limit) p.id
                FROM dbo.product_views v
                JOIN dbo.products p ON p.id = v.product_id AND p.status = 'ACTIVE'
                WHERE v.viewed_on BETWEEN :from AND :today
                GROUP BY p.id
                ORDER BY SUM(CAST(v.search_opens AS bigint)) DESC, SUM(CAST(v.views AS bigint)) DESC, p.id
                """, new MapSqlParameterSource("from", from).addValue("today", today).addValue("limit", limit),
                Long.class);
    }
}
