package vn.homestore.api.order.api;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

/** Everyone who ordered, one row per phone number, with or without an account. */
public record BuyersResponse(List<Buyer> items, long total) {

    /**
     * @param name       as written on the latest order, like ward and province
     * @param orders     all orders, cancelled ones included
     * @param spent      without cancelled orders
     * @param accountEmail the customer account used for one of these orders, or null; orders typed in by staff do not count
     */
    public record Buyer(
            String phone,
            String name,
            String ward,
            String province,
            long orders,
            long cancelled,
            BigDecimal spent,
            LocalDateTime lastOrderAt,
            String accountEmail
    ) {
    }
}
