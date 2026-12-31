package vn.homestore.api.catalog.goods.api;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record StockReceiptRequest(
        @NotBlank @Pattern(regexp = "[A-Za-z0-9][A-Za-z0-9._/-]{0,79}") String receiptCode,
        @NotBlank @Size(max = 80) String sku,
        @Min(1) @Max(1_000_000) int quantity
) {}
