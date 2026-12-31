package vn.homestore.api.catalog.goods.api;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.List;

public final class PurchaseStockResponse {
    private PurchaseStockResponse() {}

    public record Supplier(long id, String name, String phone, String email, String address,
                           String notes, boolean active) {}

    public record Batch(String code, String supplierName, BigDecimal totalCost,
                        List<StockReceiptResult> items, boolean alreadyReceived) {}

    public record CountPreviewRow(String sku, String product, String kind, int before, int reserved, int counted,
                                  int difference, boolean canConfirm, LocalDateTime inventoryUpdatedAt) {}

    public record CountResult(String code, List<CountPreviewRow> rows, boolean alreadyConfirmed) {}

    public record CountHistory(String code, String sku, String product, String kind, int before, int reserved,
                               int counted, int difference, String note, String actor, Instant countedAt) {}
}
