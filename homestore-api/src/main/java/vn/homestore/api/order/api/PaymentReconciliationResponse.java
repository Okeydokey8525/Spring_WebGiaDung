package vn.homestore.api.order.api;

import vn.homestore.api.order.domain.OrderStatus;
import vn.homestore.api.order.domain.PaymentMethod;
import vn.homestore.api.order.domain.PaymentStatus;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.List;

public record PaymentReconciliationResponse(List<Row> items, long total, int page, int size) {
    public enum Status {
        FEE_PENDING("Chưa chốt phí giao"),
        UNRECEIVED("Chưa nhận"),
        UNVERIFIED("Chưa đối soát"),
        SHORT("Nhận thiếu"),
        OVER("Nhận thừa"),
        MATCHED("Khớp"),
        REFUND_DUE("Chờ hoàn"),
        CANCELLED("Đơn hủy");

        private final String label;

        Status(String label) { this.label = label; }

        public String label() { return label; }
    }

    public record Row(long id, String orderNumber, PaymentMethod method, OrderStatus orderStatus,
                      PaymentStatus paymentStatus, LocalDateTime createdAt, String carrier,
                      String trackingCode, BigDecimal orderTotal, BigDecimal expectedNet,
                      BigDecimal received, BigDecimal refunded, BigDecimal actualNet,
                      BigDecimal difference, Status status, long revision, String reference,
                      Instant recordedAt, String recordedBy) {}
}
