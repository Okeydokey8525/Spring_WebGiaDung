package vn.homestore.api.catalog.goods.api;

public record StockReceiptResult(long productId, String sku, int quantityAfter, boolean alreadyReceived) {
    public record Item(long productId, String sku, String product, String kind, int quantity) {}
}
