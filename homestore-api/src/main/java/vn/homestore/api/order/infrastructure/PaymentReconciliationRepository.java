package vn.homestore.api.order.infrastructure;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;
import vn.homestore.api.order.api.PaymentReconciliationQuery;
import vn.homestore.api.order.api.PaymentReconciliationResponse.Row;
import vn.homestore.api.order.api.PaymentReconciliationResponse.Status;
import vn.homestore.api.order.domain.OrderStatus;
import vn.homestore.api.order.domain.PaymentMethod;
import vn.homestore.api.order.domain.PaymentStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;

@Repository
public class PaymentReconciliationRepository {
    private static final String AMOUNTS = """
            WITH source AS (
                SELECT o.id, o.order_number, o.payment_method, o.order_status, o.payment_status,
                       o.shipping_fee_confirmed, o.created_at, o.shipping_carrier_name, o.tracking_code,
                       o.total_amount, c.id AS revision, c.received_amount, c.reference, c.recorded_at, c.recorded_by,
                       CAST(CASE WHEN o.payment_status = 'REFUNDED' THEN o.total_amount
                            ELSE COALESCE(r.amount, 0) END AS DECIMAL(19,2)) AS refunded
                FROM dbo.orders o
                OUTER APPLY (
                    SELECT TOP 1 id, received_amount, reference, recorded_at, recorded_by
                    FROM dbo.order_payment_checks WHERE order_id = o.id ORDER BY id DESC
                ) c
                OUTER APPLY (
                    SELECT SUM(refund_amount) AS amount FROM dbo.order_returns
                    WHERE order_id = o.id AND status = 'COMPLETED' AND mode = 'REFUND'
                ) r
                WHERE o.payment_method IN ('COD', 'BANK_TRANSFER') AND o.currency = 'VND'
            """;
    private static final String GRADED = """
            ), net AS (
                SELECT *,
                       CASE WHEN order_status = 'CANCELLED' THEN 0
                            WHEN shipping_fee_confirmed = 1 THEN total_amount - refunded END AS expected_net,
                       received_amount - refunded AS actual_net
                FROM source
            ), graded AS (
                SELECT *, actual_net - expected_net AS difference,
                       CASE
                           WHEN expected_net IS NULL THEN 'FEE_PENDING'
                           WHEN received_amount IS NULL AND payment_status IN ('PAID', 'REFUNDED') THEN 'UNVERIFIED'
                           WHEN order_status = 'CANCELLED' AND actual_net > 0 THEN 'REFUND_DUE'
                           WHEN order_status = 'CANCELLED' AND received_amount IS NULL THEN 'CANCELLED'
                           WHEN expected_net > 0 AND (received_amount IS NULL OR received_amount = 0)
                                AND refunded = 0 THEN 'UNRECEIVED'
                           WHEN received_amount IS NULL THEN 'UNVERIFIED'
                           WHEN actual_net < expected_net THEN 'SHORT'
                           WHEN actual_net > expected_net THEN 'OVER'
                           ELSE 'MATCHED'
                       END AS match_status
                FROM net
            )
            """;

    private final NamedParameterJdbcTemplate jdbc;

    public PaymentReconciliationRepository(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public long count(PaymentReconciliationQuery query) {
        var params = new MapSqlParameterSource();
        String find = filtered(query, params);
        return jdbc.queryForObject(find + "SELECT COUNT_BIG(*) FROM graded " + byStatus(query), params, Long.class);
    }

    public List<Row> find(PaymentReconciliationQuery query, long offset, int size) {
        var params = new MapSqlParameterSource().addValue("offset", offset).addValue("size", size);
        String find = filtered(query, params);
        return rows(find + "SELECT * FROM graded " + byStatus(query) + """
                 ORDER BY created_at DESC, id DESC OFFSET :offset ROWS FETCH NEXT :size ROWS ONLY
                """, params);
    }

    public Optional<Row> findById(long orderId) {
        return rows(AMOUNTS + " AND o.id = :id\n" + GRADED + "SELECT * FROM graded",
                new MapSqlParameterSource("id", orderId)).stream().findFirst();
    }

    public void record(long orderId, BigDecimal amount, String reference, String actor) {
        jdbc.getJdbcTemplate().update("""
                INSERT INTO dbo.order_payment_checks (order_id, received_amount, reference, recorded_by)
                VALUES (?, ?, ?, ?)
                """, orderId, amount, reference, actor);
    }

    private static String filtered(PaymentReconciliationQuery query, MapSqlParameterSource params) {
        var conditions = new StringBuilder(AMOUNTS);
        if (Boolean.TRUE.equals(query.awaitingCod())) {
            conditions.append(" AND o.order_status = 'DELIVERED' AND o.payment_method = 'COD'")
                    .append(" AND o.payment_status IN ('PENDING', 'FAILED')");
        }
        if (!query.q().isEmpty()) {
            conditions.append(" AND CHARINDEX(UPPER(:q), UPPER(o.order_number)) > 0");
            params.addValue("q", query.q());
        }
        if (query.method() != null) {
            conditions.append(" AND o.payment_method = :method");
            params.addValue("method", query.method().name());
        }
        if (query.from() != null) {
            conditions.append(" AND o.created_at >= :fromDate");
            params.addValue("fromDate", java.sql.Timestamp.valueOf(query.from().atStartOfDay()));
        }
        if (query.to() != null) {
            conditions.append(" AND o.created_at < :toDate");
            params.addValue("toDate", java.sql.Timestamp.valueOf(query.to().plusDays(1).atStartOfDay()));
        }
        if (query.status() != null) params.addValue("matchStatus", query.status().name());
        return conditions.append('\n').append(GRADED).toString();
    }

    private static String byStatus(PaymentReconciliationQuery query) {
        return query.status() == null ? "" : "WHERE match_status = :matchStatus";
    }

    private List<Row> rows(String sql, MapSqlParameterSource params) {
        return jdbc.query(sql, params, (r, index) -> {
            LocalDateTime recordedAt = r.getObject("recorded_at", LocalDateTime.class);
            return new Row(r.getLong("id"), r.getString("order_number"), PaymentMethod.valueOf(r.getString("payment_method")),
                    OrderStatus.valueOf(r.getString("order_status")), PaymentStatus.valueOf(r.getString("payment_status")),
                    r.getObject("created_at", LocalDateTime.class), r.getString("shipping_carrier_name"),
                    r.getString("tracking_code"), r.getBigDecimal("total_amount"), r.getBigDecimal("expected_net"),
                    r.getBigDecimal("received_amount"), r.getBigDecimal("refunded"), r.getBigDecimal("actual_net"),
                    r.getBigDecimal("difference"), Status.valueOf(r.getString("match_status")), r.getLong("revision"),
                    r.getString("reference"), recordedAt == null ? null : recordedAt.toInstant(ZoneOffset.UTC),
                    r.getString("recorded_by"));
        });
    }
}
