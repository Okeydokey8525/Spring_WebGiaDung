package vn.homestore.api.catalog.category.api;

import java.util.List;

/** @param productCount products on sale in this category and everything below it */
public record CategoryTreeResponse(
    Long id,
    String name,
    String slug,
    String imageUrl,
    Integer sortOrder,
    long productCount,
    List<CategoryTreeResponse> children
) {
}
