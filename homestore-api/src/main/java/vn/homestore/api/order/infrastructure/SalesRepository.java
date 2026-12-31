package vn.homestore.api.order.infrastructure;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;
import vn.homestore.api.order.api.SalesResponse;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.List;

@Repository
public class SalesRepository {

    /** Agreed with the customer and not cancelled. PENDING orders have not been called about, so they are not sales. */
    public static final String SOLD = " o.order_status IN ('CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED')";
    private static final String IN_RANGE = " AND o.created_at >= :from AND o.created_at < :to";
    private static final ZoneId SHOP_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    private final NamedParameterJdbcTemplate jdbc;

    public SalesRepository(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public record Day(LocalDate date, BigDecimal sales, BigDecimal refunded, BigDecimal notPaid, long orders) {
        public BigDecimal netSales() {
            return sales.subtract(refunded);
        }
    }

    public record SoldGoods(Long productId, String name, String imageUrl, long quantity, BigDecimal sales) {
    }

    /** Include refund-only days. Order dates are stored in shop local time, while return completions are UTC. */
    public List<Day> daily(LocalDate from, LocalDate to) {
        var params = range(from, to)
                .addValue("refundFrom", from.atStartOfDay(SHOP_ZONE).withZoneSameInstant(ZoneOffset.UTC).toLocalDateTime())
                .addValue("refundTo", to.atStartOfDay(SHOP_ZONE).withZoneSameInstant(ZoneOffset.UTC).toLocalDateTime());
        return jdbc.query("""
                SELECT day, SUM(orders) AS orders, SUM(sales) AS sales,
                       SUM(refunded) AS refunded, SUM(not_paid) AS not_paid
                FROM (
                    SELECT CAST(o.created_at AS DATE) AS day, COUNT_BIG(*) AS orders,
                           SUM(o.subtotal - o.discount_amount) AS sales, 0 AS refunded,
                           SUM(CASE WHEN o.payment_status IN ('PENDING', 'FAILED')
                                    THEN o.subtotal - o.discount_amount ELSE 0 END) AS not_paid
                    FROM dbo.orders o
                    WHERE""" + SOLD + IN_RANGE + """

                    GROUP BY CAST(o.created_at AS DATE)
                    UNION ALL
                    SELECT CAST(r.completed_at AT TIME ZONE 'UTC' AT TIME ZONE 'SE Asia Standard Time' AS DATE),
                           0, 0, SUM(r.refund_amount), 0
                    FROM dbo.order_returns r JOIN dbo.orders o ON o.id = r.order_id
                    WHERE""" + SOLD + """

                      AND r.mode = 'REFUND' AND r.status = 'COMPLETED' AND r.refund_amount > 0
                      AND r.completed_at >= :refundFrom AND r.completed_at < :refundTo
                    GROUP BY CAST(r.completed_at AT TIME ZONE 'UTC' AT TIME ZONE 'SE Asia Standard Time' AS DATE)
                ) activity
                GROUP BY day
                ORDER BY day
                """, params, (row, index) -> new Day(
                row.getDate("day").toLocalDate(), row.getBigDecimal("sales"), row.getBigDecimal("refunded"),
                row.getBigDecimal("not_paid"), row.getLong("orders")));
    }

    public long countCancelled(LocalDate from, LocalDate to) {
        Long count = jdbc.queryForObject(
                "SELECT COUNT(*) FROM dbo.orders o WHERE o.order_status = 'CANCELLED'" + IN_RANGE,
                range(from, to), Long.class);
        return count == null ? 0 : count;
    }

    public SalesResponse.Waiting waiting() {
        return jdbc.queryForObject("""
                SELECT COUNT(*) AS orders, COALESCE(SUM(o.subtotal - o.discount_amount), 0) AS amount
                FROM dbo.orders o WHERE o.order_status = 'PENDING'
                """, new MapSqlParameterSource(), (row, index) ->
                new SalesResponse.Waiting(row.getLong("orders"), row.getBigDecimal("amount")));
    }

    /** The name and picture come from the latest order, so goods that left the shop still show up. */
    public List<SoldGoods> bestSellers(LocalDate from, LocalDate to, int limit) {
        return jdbc.query("""
                SELECT TOP (:limit) sold.*, latest.product_name, latest.thumbnail_url
                FROM (
                    SELECT i.product_id, SUM(CAST(i.quantity AS BIGINT)) AS quantity, SUM(i.line_total) AS sales
                    FROM dbo.order_items i JOIN dbo.orders o ON o.id = i.order_id
                    WHERE""" + SOLD + IN_RANGE + """

                    GROUP BY i.product_id
                ) sold
                CROSS APPLY (
                    SELECT TOP 1 i.product_name, i.thumbnail_url FROM dbo.order_items i
                    WHERE i.product_id = sold.product_id ORDER BY i.id DESC
                ) latest
                ORDER BY sold.quantity DESC, sold.sales DESC, sold.product_id
                """, range(from, to).addValue("limit", limit), (row, index) -> new SoldGoods(
                row.getLong("product_id"), row.getString("product_name"), row.getString("thumbnail_url"),
                row.getLong("quantity"), row.getBigDecimal("sales")));
    }

    private static MapSqlParameterSource range(LocalDate from, LocalDate to) {
        return new MapSqlParameterSource()
                .addValue("from", from.atStartOfDay())
                .addValue("to", to.atStartOfDay());
    }
}
