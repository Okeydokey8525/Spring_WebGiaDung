package vn.homestore.api.catalog.product.api;

import java.math.BigDecimal;
import java.util.List;

public record PublicProductVariantResponse(
        Long id,
        String sku,
        String barcode,
        String title,
        BigDecimal price,
        BigDecimal compareAtPrice,
        String currency,
        boolean inStock,
        int availableQuantity,
        List<PublicVariantAttributeValueResponse> attributes
) {
}
