package vn.homestore.api.content.home.infrastructure;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;
import vn.homestore.api.content.home.domain.HomeSection;
import vn.homestore.api.order.infrastructure.SalesRepository;

import java.time.LocalDate;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Repository
public class HomeRepository {

    /** Buying says far more about a group than looking at it. */
    private static final int VIEWS_PER_PURCHASE = 10;

    private final NamedParameterJdbcTemplate jdbc;

    public HomeRepository(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /** @param score purchases and views together, recent days counting more */
    public record Interest(long bought, long viewed, double score) {
        public static final Interest NONE = new Interest(0, 0, 0);
    }

    /** Whether each section is shown, in page order. */
    public Map<HomeSection, Boolean> sections() {
        Map<HomeSection, Boolean> sections = new LinkedHashMap<>();
        jdbc.query("SELECT section_key, is_shown FROM dbo.home_sections ORDER BY position", row -> {
            sections.put(HomeSection.valueOf(row.getString("section_key")), row.getBoolean("is_shown"));
        });
        return sections;
    }

    /** Position of pinned groups; null for groups without a block. Groups the owner left alone are not in the map. */
    public Map<Long, Integer> groups() {
        Map<Long, Integer> groups = new HashMap<>();
        jdbc.query("SELECT category_id, pinned_position FROM dbo.home_groups", row -> {
            groups.put(row.getLong("category_id"), row.getObject("pinned_position", Integer.class));
        });
        return groups;
    }

    public int bestSellerMinimum() {
        return jdbc.getJdbcOperations().queryForObject(
                "SELECT best_seller_minimum FROM dbo.shop_settings", Integer.class);
    }

    /**
     * What customers did in each top level category over the last {@code days} days. A purchase is one line of an
     * order, whatever the quantity, so one customer buying fifty candies does not push everything else down.
     */
    public Map<Long, Interest> interest(LocalDate today, int days) {
        Map<Long, Interest> interest = new HashMap<>();
        jdbc.query("""
                WITH tree AS (
                    SELECT id AS root_id, id FROM dbo.categories WHERE parent_id IS NULL
                    UNION ALL
                    SELECT tree.root_id, child.id FROM dbo.categories child JOIN tree ON child.parent_id = tree.id
                ),
                events AS (
                    SELECT i.product_id, CAST(o.created_at AS DATE) AS day, 1 AS bought, 0 AS viewed
                    FROM dbo.order_items i JOIN dbo.orders o ON o.id = i.order_id
                    WHERE""" + SalesRepository.SOLD + """

                      AND o.created_at >= :from AND o.created_at < DATEADD(DAY, 1, :today)
                    UNION ALL
                    SELECT product_id, viewed_on, 0, views FROM dbo.product_views
                    WHERE viewed_on >= :from AND viewed_on <= :today
                )
                SELECT tree.root_id, SUM(events.bought) AS bought, SUM(events.viewed) AS viewed,
                       SUM((events.bought * :perPurchase + events.viewed)
                           * (:days - DATEDIFF(DAY, events.day, :today)) * 1.0 / :days) AS score
                FROM events
                JOIN dbo.products p ON p.id = events.product_id
                JOIN tree ON tree.id = p.category_id
                GROUP BY tree.root_id
                """, new MapSqlParameterSource("today", today)
                .addValue("from", today.minusDays(days - 1L))
                .addValue("days", days)
                .addValue("perPurchase", VIEWS_PER_PURCHASE), row -> {
            interest.put(row.getLong("root_id"),
                    new Interest(row.getLong("bought"), row.getLong("viewed"), row.getDouble("score")));
        });
        return interest;
    }

    /** Goods customers can still buy, ordered most in the last {@code days} days. */
    public List<Long> bestSellers(LocalDate today, int days) {
        return jdbc.queryForList("""
                SELECT p.id
                FROM dbo.products p
                JOIN (
                    SELECT i.product_id, SUM(CAST(i.quantity AS BIGINT)) AS quantity, COUNT(*) AS lines
                    FROM dbo.order_items i JOIN dbo.orders o ON o.id = i.order_id
                    WHERE""" + SalesRepository.SOLD + """

                      AND o.created_at >= :from AND o.created_at < DATEADD(DAY, 1, :today)
                    GROUP BY i.product_id
                ) sold ON sold.product_id = p.id
                WHERE p.status = 'ACTIVE' AND EXISTS (
                    SELECT 1 FROM dbo.product_variants v LEFT JOIN dbo.inventory_items s ON s.variant_id = v.id
                    WHERE v.product_id = p.id AND v.status = 'ACTIVE'
                      AND (s.id IS NULL OR s.allow_backorder = 1 OR s.quantity_on_hand > s.reserved_quantity)
                )
                ORDER BY sold.quantity DESC, sold.lines DESC, p.id DESC
                """, new MapSqlParameterSource("today", today).addValue("from", today.minusDays(days - 1L)), Long.class);
    }

    public void save(List<Map.Entry<HomeSection, Boolean>> sections, List<Long> pinned, List<Long> hidden, int minimum) {
        jdbc.getJdbcOperations().update("DELETE FROM dbo.home_sections");
        for (int i = 0; i < sections.size(); i++) {
            jdbc.getJdbcOperations().update(
                    "INSERT INTO dbo.home_sections (section_key, position, is_shown) VALUES (?, ?, ?)",
                    sections.get(i).getKey().name(), i + 1, sections.get(i).getValue());
        }
        jdbc.getJdbcOperations().update("DELETE FROM dbo.home_groups");
        for (int i = 0; i < pinned.size(); i++) {
            jdbc.getJdbcOperations().update(
                    "INSERT INTO dbo.home_groups (category_id, pinned_position) VALUES (?, ?)", pinned.get(i), i + 1);
        }
        for (Long id : hidden) {
            jdbc.getJdbcOperations().update("INSERT INTO dbo.home_groups (category_id) VALUES (?)", id);
        }
        jdbc.getJdbcOperations().update("UPDATE dbo.shop_settings SET best_seller_minimum = ?", minimum);
    }
}
