package vn.homestore.api.order.infrastructure;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import vn.homestore.api.order.api.FailedDeliveryResponse;
import vn.homestore.api.order.api.FailedDeliveryResponse.Line;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Repository
public class FailedDeliveryRepository {
    private final JdbcTemplate jdbc;

    public FailedDeliveryRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public Optional<FailedDeliveryResponse> find(long orderId) {
        return jdbc.query("""
                SELECT d.reported_at, d.reported_by, d.received_at, d.received_by,
                       d.inspected_at, d.inspected_by, d.inspection_note,
                       i.order_item_id, i.sellable_quantity, i.damaged_quantity
                FROM dbo.order_failed_deliveries d
                LEFT JOIN dbo.order_failed_delivery_items i ON i.order_id = d.order_id
                WHERE d.order_id = ? ORDER BY i.order_item_id
                """, row -> {
            if (!row.next()) return Optional.empty();
            var items = new ArrayList<Line>();
            var result = new FailedDeliveryResponse(time(row, "reported_at"), row.getString("reported_by"),
                    time(row, "received_at"), row.getString("received_by"),
                    time(row, "inspected_at"), row.getString("inspected_by"), row.getString("inspection_note"), items);
            do {
                Long itemId = row.getObject("order_item_id", Long.class);
                if (itemId != null) {
                    items.add(new Line(itemId, row.getInt("sellable_quantity"), row.getInt("damaged_quantity")));
                }
            } while (row.next());
            return Optional.of(result);
        }, orderId);
    }

    public void report(long orderId, String actor) {
        jdbc.update("INSERT INTO dbo.order_failed_deliveries (order_id, reported_by) VALUES (?, ?)", orderId, actor);
    }

    public void receive(long orderId, String actor) {
        jdbc.update("""
                UPDATE dbo.order_failed_deliveries SET received_at = SYSUTCDATETIME(), received_by = ?
                WHERE order_id = ?
                """, actor, orderId);
    }

    public void inspect(long orderId, String actor, String note, List<Line> items) {
        jdbc.batchUpdate("""
                INSERT INTO dbo.order_failed_delivery_items
                    (order_id, order_item_id, sellable_quantity, damaged_quantity)
                VALUES (?, ?, ?, ?)
                """, items.stream().map(line -> new Object[] {
                orderId, line.orderItemId(), line.sellableQuantity(), line.damagedQuantity()
        }).toList());
        jdbc.update("""
                UPDATE dbo.order_failed_deliveries
                SET inspected_at = SYSUTCDATETIME(), inspected_by = ?, inspection_note = ?
                WHERE order_id = ?
                """, actor, note, orderId);
    }

    private static Instant time(ResultSet row, String column) throws SQLException {
        LocalDateTime value = row.getObject(column, LocalDateTime.class);
        return value == null ? null : value.toInstant(ZoneOffset.UTC);
    }
}
