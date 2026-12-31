package vn.homestore.api.order.infrastructure;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import vn.homestore.api.order.domain.OrderReturn.Line;
import vn.homestore.api.order.domain.OrderReturn.Mode;
import vn.homestore.api.order.domain.OrderReturn.Status;
import vn.homestore.api.order.domain.OrderReturn.Ticket;

import java.math.BigDecimal;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;

@Repository
public class OrderReturnRepository {
    private final JdbcTemplate jdbc;

    public OrderReturnRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<Ticket> tickets(long orderId) {
        return jdbc.query("""
                SELECT id, request_key, mode, status, reason, refund_amount,
                       opened_at, inspected_at, completed_at, opened_by, inspected_by, completed_by
                FROM dbo.order_returns WHERE order_id = ? ORDER BY id DESC
                """, (row, index) -> new Ticket(row.getLong("id"), row.getString("request_key"),
                Mode.valueOf(row.getString("mode")), Status.valueOf(row.getString("status")),
                row.getString("reason"), row.getBigDecimal("refund_amount"),
                time(row, "opened_at"), time(row, "inspected_at"), time(row, "completed_at"),
                row.getString("opened_by"), row.getString("inspected_by"), row.getString("completed_by")), orderId);
    }

    public List<Line> lines(long orderId) {
        return jdbc.query("""
                SELECT i.return_id, i.order_item_id, i.quantity, i.restock_quantity, i.replacement_sku
                FROM dbo.order_return_items i JOIN dbo.order_returns r ON r.id = i.return_id
                WHERE r.order_id = ? ORDER BY i.order_item_id
                """, (row, index) -> new Line(row.getLong("return_id"), row.getLong("order_item_id"),
                row.getInt("quantity"), row.getObject("restock_quantity", Integer.class),
                row.getString("replacement_sku")), orderId);
    }

    public void open(long orderId, String requestKey, Mode mode, String reason, String actor, Map<Long, Integer> quantities) {
        Long id = jdbc.queryForObject("""
                INSERT INTO dbo.order_returns (order_id, request_key, mode, status, reason, opened_by)
                OUTPUT INSERTED.id VALUES (?, ?, ?, 'OPEN', ?, ?)
                """, Long.class, orderId, requestKey, mode.name(), reason, actor);
        for (var item : quantities.entrySet()) {
            jdbc.update("INSERT INTO dbo.order_return_items(return_id, order_item_id, quantity) VALUES (?, ?, ?)",
                    id, item.getKey(), item.getValue());
        }
    }

    public void inspect(long id, Map<Long, Integer> restocks, String actor) {
        for (var item : restocks.entrySet()) {
            jdbc.update("UPDATE dbo.order_return_items SET restock_quantity = ? WHERE return_id = ? AND order_item_id = ?",
                    item.getValue(), id, item.getKey());
        }
        jdbc.update("""
                UPDATE dbo.order_returns SET status = 'INSPECTED',
                    inspected_at = SYSUTCDATETIME(), inspected_by = ? WHERE id = ?
                """, actor, id);
    }

    public void complete(long id, BigDecimal refund, String actor) {
        jdbc.update("""
                UPDATE dbo.order_returns SET status = 'COMPLETED', refund_amount = ?,
                    completed_at = SYSUTCDATETIME(), completed_by = ? WHERE id = ?
                """, refund, actor, id);
    }

    public void replace(long id, long orderItem, long variant, String sku) {
        jdbc.update("""
                UPDATE dbo.order_return_items SET replacement_variant_id = ?, replacement_sku = ?
                WHERE return_id = ? AND order_item_id = ?
                """, variant, sku, id, orderItem);
    }

    public void cancel(long id) {
        jdbc.update("UPDATE dbo.order_returns SET status = 'CANCELLED' WHERE id = ?", id);
    }

    private static Instant time(ResultSet row, String column) throws SQLException {
        LocalDateTime time = row.getObject(column, LocalDateTime.class);
        return time == null ? null : time.toInstant(ZoneOffset.UTC);
    }
}
