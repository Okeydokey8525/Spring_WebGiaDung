package vn.homestore.api.cart.api;

import vn.homestore.api.catalog.product.api.PublicVariantAttributeValueResponse;

import java.math.BigDecimal;
import java.util.List;

public record CartItemResponse(
        Long id,
        Long variantId,
        Long productId,
        String productName,
        String productSlug,
        String variantTitle,
        String sku,
        String thumbnailUrl,
        BigDecimal unitPrice,
        BigDecimal compareAtPrice,
        Integer quantity,
        BigDecimal lineTotal,
        boolean inStock,
        int maxAvailableQuantity,
        List<PublicVariantAttributeValueResponse> attributes
) {
}
