package vn.homestore.api.order.api;

import vn.homestore.api.order.domain.OrderStatus;
import vn.homestore.api.order.domain.OrderSource;
import vn.homestore.api.order.domain.PaymentMethod;
import vn.homestore.api.order.domain.PaymentStatus;
import vn.homestore.api.shop.api.TransferTarget;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

/** @param transferTo where to send the money; null unless this order is waiting for a transfer of a final amount */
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
        DeliveryPoint deliveryPoint,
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
        TransferTarget transferTo,
        LocalDateTime createdAt,
        LocalDateTime updatedAt,
        OrderSource source
) {
}
