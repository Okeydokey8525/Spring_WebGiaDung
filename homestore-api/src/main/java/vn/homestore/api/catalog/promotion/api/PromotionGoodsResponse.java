package vn.homestore.api.catalog.promotion.api;

import java.math.BigDecimal;
import java.util.List;

/** @param soldLastMonth how many were ordered in the last 30 days, all kinds together */
public record PromotionGoodsResponse(
        Long productId,
        String name,
        String imageUrl,
        int soldLastMonth,
        List<Kind> kinds
) {

    /** @param price the normal price, not the one of any promotion */
    public record Kind(Long variantId, String title, BigDecimal price, int quantity) {
    }
}
