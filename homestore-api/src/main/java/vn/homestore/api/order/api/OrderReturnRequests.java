package vn.homestore.api.order.api;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import vn.homestore.api.order.domain.OrderReturn.Mode;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

public final class OrderReturnRequests {
    private OrderReturnRequests() {}

    public record Open(@NotNull UUID requestId, @NotNull Mode mode, @Size(max = 400) String reason,
                       @NotEmpty @Size(max = 500) List<@NotNull @Valid Quantity> items) {}

    public record Quantity(@NotNull @Positive Long orderItemId, @NotNull @Positive Integer quantity) {}

    public record Inspection(@NotEmpty @Size(max = 500) List<@NotNull @Valid Restock> items) {}

    public record Restock(@NotNull @Positive Long orderItemId, @NotNull @PositiveOrZero Integer quantity) {}

    public record Refund(@NotNull @PositiveOrZero @Digits(integer = 17, fraction = 0) BigDecimal amount) {}

    public record Exchange(@NotEmpty @Size(max = 500) List<@NotNull @Valid Replacement> items) {}

    public record Replacement(@NotNull @Positive Long orderItemId, @NotBlank @Size(max = 80) String sku) {}
}
