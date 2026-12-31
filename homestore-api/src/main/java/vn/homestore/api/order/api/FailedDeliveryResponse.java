package vn.homestore.api.order.api;

import java.time.Instant;
import java.util.List;

public record FailedDeliveryResponse(
        Instant reportedAt, String reportedBy,
        Instant receivedAt, String receivedBy,
        Instant inspectedAt, String inspectedBy,
        String note, List<Line> items
) {
    public record Line(long orderItemId, int sellableQuantity, int damagedQuantity) {}
}
