package vn.homestore.api.order.api;

import vn.homestore.api.order.domain.PaymentMethod;
import vn.homestore.api.order.domain.OrderSource;
import vn.homestore.api.order.domain.PaymentStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

/** @param counts how many orders are in each stage for the current search words */
public record OrderBoardResponse(List<Row> items, long total, Counts counts) {

    /** What the shop has to do next. REFUND: the order was cancelled after the customer had paid. */
    public enum Stage {
        CALL, SEND, REFUND, SHIPPING, RETURNING, DONE, CANCELLED
    }

    public record Row(
            Long id,
            String orderNumber,
            Stage stage,
            String customerName,
            String customerPhone,
            String ward,
            String province,
            PaymentMethod paymentMethod,
            PaymentStatus paymentStatus,
            BigDecimal totalAmount,
            boolean shippingFeeConfirmed,
            LocalDateTime createdAt,
            String goods,
            String imageUrl,
            ShipmentDetails shipment,
            OrderSource source
    ) {
    }

    public record Counts(long call, long send, long refund, long shipping, long returning, long done, long cancelled) {
    }
}
