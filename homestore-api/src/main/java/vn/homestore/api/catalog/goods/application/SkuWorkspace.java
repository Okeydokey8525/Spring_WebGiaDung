package vn.homestore.api.catalog.goods.application;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.homestore.api.catalog.goods.api.SkuWorkspaceController.Price;
import vn.homestore.api.catalog.goods.api.SkuWorkspaceController.Stock;
import vn.homestore.api.catalog.variant.infrastructure.ProductVariantRepository;
import vn.homestore.api.catalog.variant.domain.VariantStatus;
import vn.homestore.api.common.error.InvalidRequestException;
import vn.homestore.api.common.error.ResourceConflictException;
import vn.homestore.api.order.infrastructure.SalesRepository;
import vn.homestore.api.shop.infrastructure.ShopChangeLog;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;

@Service
public class SkuWorkspace {
    private final JdbcTemplate jdbc;
    private final ProductVariantRepository variants;
    private final ShopChangeLog changes;

    public SkuWorkspace(JdbcTemplate jdbc, ProductVariantRepository variants, ShopChangeLog changes) {
        this.jdbc = jdbc;
        this.variants = variants;
        this.changes = changes;
    }

    @Transactional(readOnly = true)
    public List<Stock> stock(String query, boolean low, int leadDays, int page) {
        LocalDate today = LocalDate.now();
        return jdbc.query("""
                WITH recent AS (
                    SELECT i.variant_id, SUM(CAST(i.quantity AS BIGINT)) AS sold
                    FROM dbo.order_items i JOIN dbo.orders o ON o.id = i.order_id
                    WHERE %s AND o.created_at >= ? AND o.created_at < ?
                    GROUP BY i.variant_id
                ), sku_stock AS (
                    SELECT p.id AS product_id, p.name, CASE WHEN p.status = 'ACTIVE' AND v.status = 'ACTIVE' THEN 1 ELSE 0 END AS on_sale,
                           v.title, v.sku, v.price,
                           COALESCE(i.quantity_on_hand, 0) AS on_hand, COALESCE(i.low_stock_threshold, 5) AS threshold,
                           CASE WHEN i.quantity_on_hand > i.reserved_quantity
                                THEN i.quantity_on_hand - i.reserved_quantity ELSE 0 END AS available,
                           COALESCE(r.sold, 0) AS sold
                    FROM dbo.product_variants v JOIN dbo.products p ON p.id = v.product_id
                    LEFT JOIN dbo.inventory_items i ON i.variant_id = v.id
                    LEFT JOIN recent r ON r.variant_id = v.id
                    WHERE p.status <> 'ARCHIVED' AND v.status <> 'ARCHIVED'
                      AND (CHARINDEX(?, v.sku) > 0
                        OR CHARINDEX(?, p.name COLLATE Latin1_General_100_CI_AI) > 0 OR ? = '')
                )
                SELECT *, CASE WHEN on_sale = 1 AND sold > 0
                          AND CEILING(sold * CAST(? AS DECIMAL(12,2)) / 30) + threshold > available
                    THEN CAST(CEILING(sold * CAST(? AS DECIMAL(12,2)) / 30) AS BIGINT) + threshold - available
                    ELSE 0 END AS suggested
                FROM sku_stock
                WHERE ? = 0 OR (on_sale = 1 AND available <= threshold)
                ORDER BY suggested DESC, available, sku
                OFFSET ? ROWS FETCH NEXT 51 ROWS ONLY
                """.formatted(SalesRepository.SOLD), (row, index) -> new Stock(
                row.getLong("product_id"), row.getString("sku"), row.getString("name"),
                row.getString("title"), row.getBigDecimal("price"), row.getBoolean("on_sale"),
                row.getInt("on_hand"), row.getInt("available"), row.getInt("threshold"),
                row.getLong("sold"), row.getLong("suggested")),
                today.minusDays(29).atStartOfDay(), today.plusDays(1).atStartOfDay(),
                query, query, query, leadDays, leadDays, low ? 1 : 0, (long) page * 50);
    }

    @Transactional
    public void changePrices(List<Price> rows) {
        List<Price> sorted = rows.stream().sorted(Comparator.comparing(row -> normalizedSku(row.sku()))).toList();
        if (sorted.stream().map(row -> normalizedSku(row.sku())).distinct().count() != sorted.size()) {
            throw new InvalidRequestException("Mỗi SKU chỉ xuất hiện một lần.");
        }
        for (Price row : sorted) {
            var variant = variants.lockBySku(row.sku().strip())
                    .filter(item -> item.getStatus() != VariantStatus.ARCHIVED)
                    .orElseThrow(() -> new ResourceConflictException("Không tìm thấy SKU đang dùng: " + row.sku()));
            Integer available = jdbc.queryForObject(
                    "SELECT COUNT(*) FROM dbo.products WHERE id = ? AND status <> 'ARCHIVED'",
                    Integer.class, variant.getProductId());
            BigDecimal current = variant.getPrice();
            if (available == null || available == 0 || current.compareTo(row.expected()) != 0) {
                throw new ResourceConflictException("SKU " + row.sku() + " đã thay đổi. Tải lại để kiểm tra giá.");
            }
            if (row.price().remainder(BigDecimal.ONE).signum() != 0) {
                throw new InvalidRequestException("Giá VND phải là số nguyên.");
            }
            if (current.compareTo(row.price()) != 0) {
                BigDecimal compareAt = variant.getCompareAtPrice();
                if (compareAt != null && compareAt.compareTo(row.price()) <= 0) compareAt = null;
                variant.update(variant.getSku(), variant.getBarcode(), variant.getTitle(), row.price(), compareAt,
                        variant.getCostPrice(), variant.getCurrency(), variant.getStatus(), variant.getSortOrder());
                changes.priceChanged(variant.getId(), current, row.price());
            }
        }
    }

    private static String normalizedSku(String sku) {
        return sku.strip().toUpperCase(Locale.ROOT);
    }
}
