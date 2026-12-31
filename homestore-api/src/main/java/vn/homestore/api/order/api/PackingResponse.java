package vn.homestore.api.order.api;

import vn.homestore.api.order.domain.PaymentMethod;
import vn.homestore.api.order.domain.PaymentStatus;
import vn.homestore.api.order.domain.OrderStatus;

import java.math.BigDecimal;
import java.util.List;

public record PackingResponse(List<Slip> orders, long cancelledCount) {
    public record Slip(
            Long id, String orderNumber, String customerName, String customerPhone, String address,
            String orderNotes, PaymentMethod paymentMethod, PaymentStatus paymentStatus, BigDecimal codAmount,
            ShipmentDetails shipment, List<Item> items, OrderStatus orderStatus
    ) {}

    public record Item(String productName, String variantTitle, String sku, int quantity) {}
}
