package vn.homestore.api.order.api;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import vn.homestore.api.order.domain.ShippingCarrier;

import java.util.List;
import java.util.UUID;

/** A batch ID is supplied only when the shop confirms that the parcels were handed over. */
public record SaveShipmentsRequest(
        @NotEmpty @Size(max = 30) List<@NotNull @Valid Line> orders,
        UUID batch,
        boolean allowUnpaidTransfer
) {
    public record Line(
            @NotNull @Positive Long orderId,
            @NotNull @PositiveOrZero Integer revision,
            @NotNull ShippingCarrier carrier,
            @Size(max = 80) String carrierName,
            @Size(max = 64) @Pattern(regexp = "[A-Za-z0-9][A-Za-z0-9._/-]*|",
                    message = "Mã vận đơn chỉ dùng chữ, số, dấu chấm, gạch hoặc dấu /.") String trackingCode
    ) {}
}
