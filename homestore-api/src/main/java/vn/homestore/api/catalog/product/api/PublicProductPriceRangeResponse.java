package vn.homestore.api.catalog.product.api;

import java.math.BigDecimal;

public record PublicProductPriceRangeResponse(
        BigDecimal minPrice,
        BigDecimal maxPrice,
        BigDecimal minCompareAtPrice,
        BigDecimal maxCompareAtPrice,
        String currency
) {
}
