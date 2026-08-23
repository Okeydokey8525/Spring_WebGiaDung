package vn.homestore.api.catalog.product.api;

public record PublicProductAttributeValueResponse(
        Long id,
        String value,
        String slug
) {
}
