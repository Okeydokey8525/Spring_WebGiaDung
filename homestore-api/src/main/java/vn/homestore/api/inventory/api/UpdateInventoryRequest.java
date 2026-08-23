package vn.homestore.api.inventory.api;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record UpdateInventoryRequest(
        @NotNull(message = "Quantity on hand is required")
        @Min(value = 0, message = "Quantity on hand cannot be negative")
        Integer quantityOnHand,

        @NotNull(message = "Low stock threshold is required")
        @Min(value = 0, message = "Low stock threshold cannot be negative")
        Integer lowStockThreshold,

        Boolean allowBackorder
) {
}
