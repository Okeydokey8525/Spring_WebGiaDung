package vn.homestore.api.catalog.variant.api;

public record VariantAttributeAssignmentResponse(
        Long id,
        Long productAttributeId,
        Long attributeValueId
) {
}
