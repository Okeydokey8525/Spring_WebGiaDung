package vn.homestore.api.identity.infrastructure;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;
import vn.homestore.api.common.text.SearchText;
import vn.homestore.api.identity.api.AdminCustomerResponse;

import java.sql.Timestamp;

@Repository
public class CustomerAccountRepository {

    /** Accents are ignored. The collation keeps đ apart from d, hence REPLACE. */
    private static final String FOUND = """
            FROM dbo.user_accounts a
            WHERE a.role = 'CUSTOMER'
              AND (:words = '%%' OR a.email LIKE :words ESCAPE '\\'
                   OR REPLACE(REPLACE(a.full_name COLLATE Latin1_General_100_BIN2, N'đ', N'd'), N'Đ', N'D')
                          COLLATE Latin1_General_100_CI_AI LIKE :words ESCAPE '\\')
            """;

    private final NamedParameterJdbcTemplate jdbc;

    public CustomerAccountRepository(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public AdminCustomerResponse find(String query, int page, int size) {
        String words = SearchText.removeAccents(SearchText.normalize(query)).replaceAll("[\\\\%_\\[]", "\\\\$0");
        MapSqlParameterSource params = new MapSqlParameterSource("words", "%" + words + "%")
                .addValue("offset", (long) page * size)
                .addValue("size", size);
        Long total = jdbc.queryForObject("SELECT COUNT(*) " + FOUND, params, Long.class);
        return new AdminCustomerResponse(jdbc.query("""
                SELECT a.id, a.full_name, a.email, a.is_active, a.created_at, bought.orders, bought.spent
                FROM (SELECT a.* %s) a
                OUTER APPLY (
                    SELECT COUNT(*) AS orders,
                           COALESCE(SUM(CASE WHEN o.order_status <> 'CANCELLED' THEN o.total_amount END), 0) AS spent
                    FROM dbo.orders o WHERE o.user_id = a.id
                ) bought
                ORDER BY a.id DESC OFFSET :offset ROWS FETCH NEXT :size ROWS ONLY
                """.formatted(FOUND), params, (row, index) -> new AdminCustomerResponse.Account(
                row.getLong("id"), row.getString("full_name"), row.getString("email"), row.getBoolean("is_active"),
                row.getLong("orders"), row.getBigDecimal("spent"),
                row.getObject("created_at", Timestamp.class).toLocalDateTime())), total == null ? 0 : total);
    }
}
