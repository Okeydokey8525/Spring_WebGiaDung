package vn.homestore.api.order.infrastructure;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;
import vn.homestore.api.order.api.BuyersResponse;

import java.sql.Timestamp;

/** Checkout stores phone numbers in one form, so equal text means the same number. */
@Repository
public class BuyerRepository {

    private final NamedParameterJdbcTemplate jdbc;

    public BuyerRepository(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /** The latest buyer comes first. A search looks at every order of a person, not only at the latest name. */
    public BuyersResponse find(String query, int page, int size) {
        MapSqlParameterSource params = new MapSqlParameterSource();
        String matches = OrderBoardRepository.matching(query, params);
        String buyers = """
                WITH buyers AS (
                    SELECT o.customer_phone AS phone, COUNT(*) AS orders,
                           COUNT(CASE WHEN o.order_status = 'CANCELLED' THEN 1 END) AS cancelled,
                           SUM(CASE WHEN o.order_status = 'CANCELLED' THEN 0 ELSE o.total_amount END) AS spent,
                           MAX(o.created_at) AS last_order_at
                    FROM dbo.orders o%s
                    GROUP BY o.customer_phone
                )
                """.formatted(matches.isEmpty() ? "" : """

                    WHERE o.customer_phone IN (SELECT o.customer_phone FROM dbo.orders o WHERE 1 = 1 %s)
                """.formatted(matches));

        Long total = jdbc.queryForObject(buyers + "SELECT COUNT(*) FROM buyers", params, Long.class);
        params.addValue("offset", (long) page * size).addValue("size", size);
        return new BuyersResponse(jdbc.query(buyers + """
                SELECT b.*, latest.customer_name, latest.shipping_ward, latest.shipping_province, account.email
                FROM buyers b
                CROSS APPLY (
                    SELECT TOP 1 o.customer_name, o.shipping_ward, o.shipping_province
                    FROM dbo.orders o WHERE o.customer_phone = b.phone ORDER BY o.created_at DESC, o.id DESC
                ) latest
                OUTER APPLY (
                    SELECT TOP 1 a.email
                    FROM dbo.orders o JOIN dbo.user_accounts a ON a.id = o.user_id
                    WHERE o.customer_phone = b.phone AND a.role = 'CUSTOMER'
                    ORDER BY o.created_at DESC, o.id DESC
                ) account
                ORDER BY b.last_order_at DESC, b.phone OFFSET :offset ROWS FETCH NEXT :size ROWS ONLY
                """, params, (row, index) -> new BuyersResponse.Buyer(
                row.getString("phone"), row.getString("customer_name"),
                row.getString("shipping_ward"), row.getString("shipping_province"),
                row.getLong("orders"), row.getLong("cancelled"), row.getBigDecimal("spent"),
                row.getObject("last_order_at", Timestamp.class).toLocalDateTime(), row.getString("email"))),
                total == null ? 0 : total);
    }
}
