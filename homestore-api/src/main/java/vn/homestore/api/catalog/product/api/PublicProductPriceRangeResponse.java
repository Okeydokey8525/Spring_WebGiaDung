package vn.homestore.api.catalog.product.api;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * @param minCompareAtPrice old price of the kind that costs {@code minPrice}, null when that kind is not reduced
 * @param discountPercent   largest reduction among the kinds, 0 when nothing is reduced
 * @param discountEndsOn    last day of that reduction, null when it has no end
 */
public record PublicProductPriceRangeResponse(
        BigDecimal minPrice,
        BigDecimal maxPrice,
        BigDecimal minCompareAtPrice,
        BigDecimal maxCompareAtPrice,
        int discountPercent,
        LocalDate discountEndsOn,
        String currency
) {
}
