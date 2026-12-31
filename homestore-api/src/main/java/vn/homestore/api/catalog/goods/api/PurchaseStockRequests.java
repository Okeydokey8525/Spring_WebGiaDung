package vn.homestore.api.catalog.goods.api;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

public final class PurchaseStockRequests {
    private PurchaseStockRequests() {}

    public record SaveSupplier(@NotBlank @Size(max = 160) String name,
                               @Size(max = 40) String phone, @Email @Size(max = 180) String email,
                               @Size(max = 250) String address, @Size(max = 500) String notes,
                               @NotNull Boolean active) {}

    public record ReceiptBatch(@NotBlank @Pattern(regexp = "[A-Za-z0-9][A-Za-z0-9._/-]{0,79}") String receiptCode,
                               @NotNull @Positive Long supplierId,
                               @NotEmpty @Size(max = 50) List<@NotNull @Valid ReceiptLine> rows) {}

    public record ReceiptLine(@NotBlank @Size(max = 80) String sku,
                              @Min(1) @Max(1_000_000) int quantity,
                              @NotNull @PositiveOrZero @Max(1_000_000_000) @Digits(integer = 10, fraction = 0) BigDecimal unitCost) {}

    public record CountPreview(@NotEmpty @Size(max = 50) List<@NotNull @Valid CountInput> rows) {}

    public record CountInput(@NotBlank @Size(max = 80) String sku,
                             @NotNull @Min(0) @Max(1_000_000) Integer counted) {}

    public record ConfirmCount(@NotNull UUID countCode, @Size(max = 300) String note,
                               @NotEmpty @Size(max = 50) List<@NotNull @Valid CountLine> rows) {}

    public record CountLine(@NotBlank @Size(max = 80) String sku,
                            @NotNull @Min(0) @Max(1_000_000) Integer counted,
                            @Min(0) int before, @Min(0) int reserved, LocalDateTime inventoryUpdatedAt) {}
}
