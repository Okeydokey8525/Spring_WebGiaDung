package vn.homestore.api.catalog.promotion.infrastructure;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;
import vn.homestore.api.catalog.promotion.api.PromotionGoodsResponse;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Repository
public class PromotionGoodsRepository {

    public record PromotionPrice(BigDecimal price, LocalDate endsOn) {
    }

    /** Goods the shop has just started to sell have not had their chance yet. */
    private static final int DAYS_ON_SHELF = 14;

    private static final String SOLD_LAST_30_DAYS = """
            OUTER APPLY (
                SELECT COALESCE(SUM(oi.quantity), 0) AS quantity
                FROM dbo.order_items oi
                JOIN dbo.orders o ON o.id = oi.order_id
                WHERE oi.product_id = p.id AND o.order_status <> 'CANCELLED'
                  AND o.created_at >= DATEADD(DAY, -30, SYSUTCDATETIME())
            ) sold
            """;

    private final NamedParameterJdbcTemplate jdbc;

    public PromotionGoodsRepository(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /** The lowest running price per variant. A price that is not under the normal one is no discount and is left out. */
    public Map<Long, PromotionPrice> findRunningPrices(Collection<Long> variantIds, LocalDate today) {
        Map<Long, PromotionPrice> prices = new LinkedHashMap<>();
        if (variantIds.isEmpty()) {
            return prices;
        }
        jdbc.query("""
                SELECT ranked.variant_id, ranked.price, ranked.ends_on
                FROM (
                    SELECT pp.variant_id, pp.price, pr.ends_on,
                           ROW_NUMBER() OVER (PARTITION BY pp.variant_id ORDER BY pp.price, pr.ends_on DESC) AS place
                    FROM dbo.promotion_prices pp
                    JOIN dbo.promotions pr ON pr.id = pp.promotion_id
                    JOIN dbo.product_variants v ON v.id = pp.variant_id
                    WHERE pp.variant_id IN (:ids) AND pr.starts_on <= :today AND pr.ends_on >= :today
                      AND pp.price < v.price
                ) ranked
                WHERE ranked.place = 1
                """, new MapSqlParameterSource("ids", variantIds).addValue("today", today), row -> {
            prices.put(row.getLong("variant_id"),
                    new PromotionPrice(row.getBigDecimal("price"), row.getDate("ends_on").toLocalDate()));
        });
        return prices;
    }

    public List<PromotionGoodsResponse> findByProducts(Collection<Long> productIds) {
        return productIds.isEmpty() ? List.of()
                : goods("p.id IN (:ids)", new MapSqlParameterSource("ids", productIds));
    }

    public List<PromotionGoodsResponse> findByPromotions(Collection<Long> promotionIds) {
        return promotionIds.isEmpty() ? List.of() : goods("""
                p.id IN (SELECT chosen.product_id FROM dbo.promotion_prices pp
                         JOIN dbo.product_variants chosen ON chosen.id = pp.variant_id
                         WHERE pp.promotion_id IN (:ids))
                """, new MapSqlParameterSource("ids", promotionIds));
    }

    /** Goods on sale in this category and in the ones below it. */
    public List<PromotionGoodsResponse> findByCategory(Long categoryId) {
        return goods("""
                p.status = 'ACTIVE' AND (c.id = :category OR c.parent_id = :category
                    OR c.parent_id IN (SELECT id FROM dbo.categories WHERE parent_id = :category))
                """, new MapSqlParameterSource("category", categoryId));
    }

    /**
     * Goods worth putting on promotion: at the speed of the last 30 days the stock lasts longer than 60 days. The ones
     * that hold the most money come first. Goods already in a running or coming promotion are left out.
     */
    public List<PromotionGoodsResponse> findSlowMoving(LocalDate today, int size) {
        List<Long> ids = jdbc.queryForList("""
                SELECT TOP (:size) p.id
                FROM dbo.products p
                CROSS APPLY (
                    SELECT SUM(i.quantity_on_hand - i.reserved_quantity) AS quantity,
                           SUM((i.quantity_on_hand - i.reserved_quantity) * v.price) AS worth
                    FROM dbo.product_variants v
                    JOIN dbo.inventory_items i ON i.variant_id = v.id
                    WHERE v.product_id = p.id AND v.status = 'ACTIVE' AND v.price > 0
                      AND i.quantity_on_hand > i.reserved_quantity
                ) stock
                """ + SOLD_LAST_30_DAYS + """
                WHERE p.status = 'ACTIVE' AND p.created_at <= DATEADD(DAY, :shelfDays, SYSUTCDATETIME())
                  AND stock.quantity > 2 * sold.quantity
                  AND NOT EXISTS (
                      SELECT 1 FROM dbo.promotion_prices pp
                      JOIN dbo.promotions pr ON pr.id = pp.promotion_id AND pr.ends_on >= :today
                      JOIN dbo.product_variants v ON v.id = pp.variant_id
                      WHERE v.product_id = p.id)
                ORDER BY stock.worth * (1 - 2.0 * sold.quantity / stock.quantity) DESC, p.id
                """, new MapSqlParameterSource("size", size).addValue("today", today)
                .addValue("shelfDays", -DAYS_ON_SHELF), Long.class);
        Map<Long, PromotionGoodsResponse> found = new LinkedHashMap<>();
        ids.forEach(id -> found.put(id, null));
        findByProducts(ids).forEach(goods -> found.put(goods.productId(), goods));
        return found.values().stream().filter(goods -> goods != null).toList();
    }

    private List<PromotionGoodsResponse> goods(String condition, MapSqlParameterSource params) {
        Map<Long, PromotionGoodsResponse> goods = new LinkedHashMap<>();
        jdbc.query("""
                SELECT p.id, p.name, picture.url, sold.quantity AS sold, v.id AS variant_id, v.title, v.price,
                       i.quantity_on_hand - i.reserved_quantity AS quantity
                FROM dbo.products p
                JOIN dbo.categories c ON c.id = p.category_id
                JOIN dbo.product_variants v ON v.product_id = p.id AND v.status = 'ACTIVE' AND v.price > 0
                LEFT JOIN dbo.inventory_items i ON i.variant_id = v.id
                OUTER APPLY (
                    SELECT TOP 1 m.url FROM dbo.product_media m
                    WHERE m.product_id = p.id AND m.media_type = 'IMAGE'
                    ORDER BY m.is_primary DESC, m.sort_order, m.id
                ) picture
                """ + SOLD_LAST_30_DAYS + " WHERE " + condition + " ORDER BY p.name, p.id, v.sort_order, v.id",
                params, row -> {
            PromotionGoodsResponse item = goods.get(row.getLong("id"));
            if (item == null) {
                item = new PromotionGoodsResponse(row.getLong("id"), row.getString("name"), row.getString("url"),
                        row.getInt("sold"), new ArrayList<>());
                goods.put(item.productId(), item);
            }
            item.kinds().add(new PromotionGoodsResponse.Kind(
                    row.getLong("variant_id"), row.getString("title"), row.getBigDecimal("price"),
                    row.getInt("quantity")));
        });
        return List.copyOf(goods.values());
    }
}
