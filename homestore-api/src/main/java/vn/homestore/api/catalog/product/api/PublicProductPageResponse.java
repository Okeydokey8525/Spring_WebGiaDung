package vn.homestore.api.catalog.product.api;

import java.util.List;

/** @param reading null when there was no search text */
public record PublicProductPageResponse(
        List<PublicProductSummaryResponse> items,
        int page,
        int size,
        long totalElements,
        int totalPages,
        SearchReadingResponse reading
) {
}
