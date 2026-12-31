package vn.homestore.api.order.api;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import vn.homestore.api.order.domain.OrderSource;
import vn.homestore.api.order.domain.PaymentMethod;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

public record ManualOrderRequest(
        @NotNull UUID requestId,
        @NotNull OrderSource source,
        @NotBlank(message = "Nhập tên người nhận.") @Size(max = 120) String customerName,
        @NotBlank(message = "Nhập số điện thoại.") @Size(max = 20) String customerPhone,
        @NotBlank(message = "Nhập địa chỉ giao hàng.") @Size(max = 255) String shippingAddressLine1,
        @NotBlank(message = "Nhập phường hoặc xã.") @Size(max = 100) String shippingWard,
        @NotBlank(message = "Nhập tỉnh hoặc thành phố.") @Size(max = 100) String shippingProvince,
        @Size(max = 500) String orderNotes,
        @NotNull PaymentMethod paymentMethod,
        @NotNull(message = "Nhập phí giao, hoặc nhập 0 nếu miễn phí.") @PositiveOrZero
        @DecimalMax("100000000") @Digits(integer = 9, fraction = 0) BigDecimal shippingFee,
        @NotEmpty @Size(max = 50) List<@NotNull @Valid Line> items
) {
    public record Line(@NotNull @Positive Long variantId,
                       @NotNull @Min(1) @Max(1_000_000) Integer quantity,
                       @NotNull @PositiveOrZero @Digits(integer = 17, fraction = 2) BigDecimal expectedPrice) {}
}
