package vn.homestore.api.catalog.product.api;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/** @param discountEndsOn last day of the promotion that gives this price, null when there is none */
public record PublicProductVariantResponse(
        Long id,
        String sku,
        String barcode,
        String title,
        BigDecimal price,
        BigDecimal compareAtPrice,
        int discountPercent,
        LocalDate discountEndsOn,
        String currency,
        boolean inStock,
        int availableQuantity,
        List<PublicVariantAttributeValueResponse> attributes
) {
}
