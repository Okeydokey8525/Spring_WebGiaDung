package vn.homestore.api.order.api;

import java.math.BigDecimal;

public record OrderItemResponse(
        Long id,
        Long variantId,
        Long productId,
        String productName,
        String productSlug,
        String variantTitle,
        String sku,
        String thumbnailUrl,
        BigDecimal unitPrice,
        Integer quantity,
        BigDecimal lineTotal,
        String attributesJson
) {
}
