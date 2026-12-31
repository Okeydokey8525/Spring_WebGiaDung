package vn.homestore.api.catalog.product.api;

import java.math.BigDecimal;

/** Public fields needed to publish one sellable variant in a shopping feed. */
public record MerchantProductResponse(
        long variantId, String sku, String slug, String title, String description,
        String imageUrl, String brand, BigDecimal price, String currency, boolean inStock
) {
}
