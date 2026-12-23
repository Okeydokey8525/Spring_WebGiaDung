package vn.homestore.api.catalog.goods.api;

import java.math.BigDecimal;
import java.util.List;

/** @param counts how many goods each tab holds for the current search words */
public record GoodsPageResponse(List<Row> items, long total, Counts counts) {

    public record Row(
            Long id,
            String slug,
            String name,
            String categoryName,
            boolean onSale,
            String imageUrl,
            BigDecimal minPrice,
            BigDecimal maxPrice,
            int kindCount,
            int quantity,
            boolean soldOut,
            boolean runningLow
    ) {
    }

    public record Counts(long all, long selling, long low, long out, long hidden) {
    }
}
