package vn.homestore.api.catalog.variant.api;

import jakarta.validation.constraints.NotNull;

public record VariantAttributeAssignmentRequest(
        @NotNull(message = "Product attribute ID is required")
        Long productAttributeId,

        @NotNull(message = "Attribute value ID is required")
        Long attributeValueId
) {
}
