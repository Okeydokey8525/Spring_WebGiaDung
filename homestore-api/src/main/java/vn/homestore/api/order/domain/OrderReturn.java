package vn.homestore.api.order.domain;

import java.math.BigDecimal;
import java.time.Instant;

public final class OrderReturn {
    private OrderReturn() {}

    public enum Mode { REFUND, EXCHANGE }
    public enum Status { OPEN, INSPECTED, COMPLETED, CANCELLED }

    public record Ticket(long id, String requestKey, Mode mode, Status status, String reason, BigDecimal refundAmount,
                         Instant openedAt, Instant inspectedAt, Instant completedAt,
                         String openedBy, String inspectedBy, String completedBy) {}

    public record Line(long returnId, long orderItemId, int quantity, Integer restockQuantity, String replacementSku) {}
}
