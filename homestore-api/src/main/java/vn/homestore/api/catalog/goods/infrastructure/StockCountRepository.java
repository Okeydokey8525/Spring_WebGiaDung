package vn.homestore.api.catalog.goods.infrastructure;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import vn.homestore.api.catalog.goods.api.PurchaseStockResponse.CountHistory;
import vn.homestore.api.catalog.goods.api.PurchaseStockResponse.CountPreviewRow;

import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;

@Repository
public class StockCountRepository {
    private final JdbcTemplate jdbc;

    public StockCountRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public Optional<Header> lock(String code) {
        return jdbc.query("""
                SELECT note FROM dbo.goods_stock_counts WITH (UPDLOCK, HOLDLOCK) WHERE count_code = ?
                """, (row, index) -> new Header(row.getString("note")), code).stream().findFirst();
    }

    public List<CountPreviewRow> find(String code) {
        return jdbc.query("""
                SELECT sku, product_name, variant_title, quantity_before, reserved_quantity, quantity_counted, inventory_updated_at
                FROM dbo.goods_stock_count_lines WHERE count_code = ? ORDER BY sku
                """, (row, index) -> new CountPreviewRow(row.getString("sku"), row.getString("product_name"),
                row.getString("variant_title"), row.getInt("quantity_before"), row.getInt("reserved_quantity"),
                row.getInt("quantity_counted"), row.getInt("quantity_counted") - row.getInt("quantity_before"), true,
                row.getObject("inventory_updated_at", LocalDateTime.class)), code);
    }

    public void create(String code, String note, String actor) {
        jdbc.update("INSERT INTO dbo.goods_stock_counts(count_code, note, actor_name) VALUES (?, ?, ?)", code, note, actor);
    }

    public void addLine(String code, long variantId, CountPreviewRow row) {
        jdbc.update("""
                INSERT INTO dbo.goods_stock_count_lines(count_code, variant_id, sku, product_name, variant_title,
                    quantity_before, reserved_quantity, quantity_counted, inventory_updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, code, variantId, row.sku(), row.product(), row.kind(), row.before(), row.reserved(),
                row.counted(), row.inventoryUpdatedAt());
    }

    public List<CountHistory> history(String query, int page) {
        return jdbc.query("""
                SELECT h.count_code, h.note, h.actor_name, h.counted_at, l.sku, l.product_name, l.variant_title,
                       l.quantity_before, l.reserved_quantity, l.quantity_counted
                FROM dbo.goods_stock_counts h JOIN dbo.goods_stock_count_lines l ON l.count_code = h.count_code
                WHERE ? = '' OR h.count_code = ? OR l.sku = ?
                ORDER BY h.counted_at DESC, h.count_code, l.sku OFFSET ? ROWS FETCH NEXT 51 ROWS ONLY
                """, (row, index) -> new CountHistory(row.getString("count_code"), row.getString("sku"),
                row.getString("product_name"), row.getString("variant_title"), row.getInt("quantity_before"),
                row.getInt("reserved_quantity"), row.getInt("quantity_counted"),
                row.getInt("quantity_counted") - row.getInt("quantity_before"), row.getString("note"),
                row.getString("actor_name"), row.getObject("counted_at", LocalDateTime.class).toInstant(ZoneOffset.UTC)),
                query, query, query, (long) page * 50);
    }

    public record Header(String note) {}
}
