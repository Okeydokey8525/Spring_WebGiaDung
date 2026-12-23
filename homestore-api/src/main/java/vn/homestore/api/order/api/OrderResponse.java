package vn.homestore.api.order.api;

import vn.homestore.api.order.domain.OrderStatus;
import vn.homestore.api.order.domain.PaymentMethod;
import vn.homestore.api.order.domain.PaymentStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record OrderResponse(
        Long id,
        String orderNumber,
        Long userId,
        String customerName,
        String customerEmail,
        String customerPhone,
        String shippingAddressLine1,
        String shippingWard,
        String shippingDistrict,
        String shippingProvince,
        String shippingCountry,
        String orderNotes,
        PaymentMethod paymentMethod,
        PaymentStatus paymentStatus,
        OrderStatus orderStatus,
        String currency,
        BigDecimal subtotal,
        BigDecimal shippingFee,
        boolean shippingFeeConfirmed,
        BigDecimal discountAmount,
        BigDecimal totalAmount,
        List<OrderItemResponse> items,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
}
