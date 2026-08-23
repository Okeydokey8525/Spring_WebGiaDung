package vn.homestore.api.inventory.api;

import jakarta.validation.constraints.NotNull;

public record AdjustStockRequest(
        @NotNull(message = "Adjustment delta is required")
        Integer delta
) {
}
