package vn.homestore.api.catalog.product.application;

import java.math.BigDecimal;
import java.util.List;

/** Every field except {@code sort} may be null, which means "do not filter by this". */
public record ProductFilter(
        String query,
        String categorySlug,
        String brandSlug,
        BigDecimal minPrice,
        BigDecimal maxPrice,
        boolean inStockOnly,
        boolean discountedOnly,
        ProductSort sort,
        List<Long> attributeValues,
        boolean includeFacets
) {
}
