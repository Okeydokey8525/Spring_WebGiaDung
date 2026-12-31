package vn.homestore.api.order.api;

import vn.homestore.api.order.domain.OrderReturn.Mode;
import vn.homestore.api.order.domain.OrderReturn.Status;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public record OrderReturnsResponse(boolean canOpen, BigDecimal refundedTotal, List<Returnable> items, List<Ticket> tickets) {
    public record Returnable(Long id, String productName, String variantTitle, String sku,
                             int purchased, int remaining, BigDecimal unitPrice) {}

    public record Ticket(long id, Mode mode, Status status, String reason, BigDecimal refundAmount,
                         BigDecimal refundLimit, Instant openedAt, Instant inspectedAt, Instant completedAt,
                         String openedBy, String inspectedBy, String completedBy, List<Item> items) {}

    public record Item(long orderItemId, String productName, String variantTitle, String sku,
                       int quantity, Integer restockQuantity, String replacementSku) {}

    public record Replacement(String sku, String productName, String variantTitle, int available) {}
}
