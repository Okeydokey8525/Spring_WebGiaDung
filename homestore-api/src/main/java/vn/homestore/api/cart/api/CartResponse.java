package vn.homestore.api.cart.api;

import java.math.BigDecimal;
import java.util.List;

public record CartResponse(
        Long id,
        String sessionToken,
        Long userId,
        String currency,
        int itemCount,
        BigDecimal subtotal,
        List<CartItemResponse> items
) {
    public static CartResponse empty(String sessionToken, Long userId) {
        return new CartResponse(null, sessionToken, userId, "VND", 0, BigDecimal.ZERO, List.of());
    }
}
