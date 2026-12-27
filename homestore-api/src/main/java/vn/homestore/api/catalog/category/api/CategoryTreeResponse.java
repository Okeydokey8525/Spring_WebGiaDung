package vn.homestore.api.catalog.category.api;

import java.util.List;

/**
 * @param imageUrl the picture the owner chose, otherwise one of the newest goods below; null when there is neither
 * @param productCount products on sale in this category and everything below it
 */
public record CategoryTreeResponse(
    Long id,
    String name,
    String slug,
    String description,
    String imageUrl,
    String bannerUrl,
    String bannerPhoneUrl,
    Integer sortOrder,
    long productCount,
    List<CategoryTreeResponse> children
) {
}
