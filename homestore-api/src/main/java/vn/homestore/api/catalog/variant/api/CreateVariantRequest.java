package vn.homestore.api.catalog.variant.api;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import vn.homestore.api.catalog.variant.domain.VariantStatus;

import java.math.BigDecimal;
import java.util.List;

public record CreateVariantRequest(
        @NotBlank(message = "SKU is required")
        @Size(max = 80, message = "SKU cannot exceed 80 characters")
        String sku,

        @Size(max = 100, message = "Barcode cannot exceed 100 characters")
        String barcode,

        @NotBlank(message = "Title is required")
        @Size(max = 200, message = "Title cannot exceed 200 characters")
        String title,

        @NotNull(message = "Price is required")
        @DecimalMin(value = "0.0", message = "Price cannot be negative")
        BigDecimal price,

        @DecimalMin(value = "0.0", message = "Compare at price cannot be negative")
        BigDecimal compareAtPrice,

        @DecimalMin(value = "0.0", message = "Cost price cannot be negative")
        BigDecimal costPrice,

        @Size(max = 3, message = "Currency must be 3 characters ISO code")
        String currency,

        VariantStatus status,

        Integer sortOrder,

        @Valid
        List<VariantAttributeAssignmentRequest> attributes
) {
}
