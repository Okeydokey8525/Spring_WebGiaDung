package vn.homestore.api.catalog.promotion.domain;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;

/**
 * What a customer pays for one variant today.
 *
 * @param oldPrice the higher price to cross out, null when nothing is taken off
 * @param endsOn   last day of the promotion that gives this price, null when the price has no end
 */
public record Offer(BigDecimal price, BigDecimal oldPrice, LocalDate endsOn) {

    /** Rounded down, so the shop never promises more than it gives. */
    public int discountPercent() {
        if (oldPrice == null || price.signum() == 0) {
            return 0;
        }
        return oldPrice.subtract(price).multiply(BigDecimal.valueOf(100))
                .divide(oldPrice, 0, RoundingMode.DOWN).intValue();
    }
}
