package vn.homestore.api.catalog.product.api;

public record PublicVariantAttributeValueResponse(
        Long productAttributeId,
        Long attributeValueId,
        String attributeName,
        String attributeSlug,
        String attributeValue,
        String attributeValueSlug
) {
}
