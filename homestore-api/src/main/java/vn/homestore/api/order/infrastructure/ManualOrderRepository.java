package vn.homestore.api.order.infrastructure;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public class ManualOrderRepository {
    private final JdbcTemplate jdbc;

    public ManualOrderRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<CatalogItem> search(String query) {
        return jdbc.query("""
                SELECT TOP 20 v.id, CASE WHEN i.quantity_on_hand > i.reserved_quantity
                        THEN i.quantity_on_hand - i.reserved_quantity ELSE 0 END AS available
                FROM dbo.product_variants v
                JOIN dbo.products p ON p.id = v.product_id
                LEFT JOIN dbo.inventory_items i ON i.variant_id = v.id
                WHERE v.status = 'ACTIVE' AND p.status = 'ACTIVE' AND v.currency = 'VND'
                  AND (CHARINDEX(UPPER(?), UPPER(v.sku)) > 0
                       OR CHARINDEX(?, p.name COLLATE Latin1_General_100_CI_AI) > 0
                       OR CHARINDEX(?, v.title COLLATE Latin1_General_100_CI_AI) > 0)
                ORDER BY CASE WHEN UPPER(v.sku) = UPPER(?) THEN 0 ELSE 1 END,
                         CASE WHEN i.quantity_on_hand > i.reserved_quantity THEN 0 ELSE 1 END, p.name, v.sku
                """, (row, index) -> new CatalogItem(row.getLong("id"), row.getInt("available")),
                query, query, query, query);
    }

    /** Take the same range lock whether this admin request is new or already committed. */
    public Optional<Long> lockRequest(UUID key) {
        return jdbc.query("""
                SELECT order_id FROM dbo.order_manual_requests WITH (UPDLOCK, HOLDLOCK) WHERE request_key = ?
                """, (row, index) -> row.getLong("order_id"), key.toString()).stream().findFirst();
    }

    public void record(UUID key, long orderId, Long actorId) {
        jdbc.update("INSERT INTO dbo.order_manual_requests(request_key, order_id, entered_by) VALUES (?, ?, ?)",
                key.toString(), orderId, actorId);
    }

    public record CatalogItem(long variantId, int available) {}
}
