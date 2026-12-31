package vn.homestore.api.catalog.product.api;

import java.util.List;

public record TrendingProductsResponse(List<PublicProductSummaryResponse> items, boolean ranked) {}
