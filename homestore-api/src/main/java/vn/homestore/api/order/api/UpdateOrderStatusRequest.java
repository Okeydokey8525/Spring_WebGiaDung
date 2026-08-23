package vn.homestore.api.order.api;

import jakarta.validation.constraints.NotNull;
import vn.homestore.api.order.domain.OrderStatus;
import vn.homestore.api.order.domain.PaymentStatus;

public record UpdateOrderStatusRequest(
        @NotNull(message = "Order status is required")
        OrderStatus orderStatus,

        PaymentStatus paymentStatus
) {
}
