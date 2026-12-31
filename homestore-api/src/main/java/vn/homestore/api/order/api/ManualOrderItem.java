package vn.homestore.api.order.api;

import java.math.BigDecimal;

public record ManualOrderItem(long variantId, String sku, String product, String variant,
                              BigDecimal price, int available, String thumbnailUrl) {}
