package vn.homestore.api.order.api;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/**
 * Money here covers merchandise after discounts and excludes shipping. Confirmed orders count by order date,
 * and recorded merchandise refunds count by completion date in shop time. Cancelled orders are excluded.
 *
 * @param to          last day included
 * @param previousTo  last day included in the period being compared
 * @param notPaid     part of {@code sales} the customers still owe
 * @param waiting     orders the shop has not called about yet, whatever their date; not part of {@code sales}
 * @param cancelled   orders placed in this period and cancelled later
 * @param byMonth     true when each bar is a month instead of a day
 */
public record SalesResponse(
        LocalDate from,
        LocalDate to,
        LocalDate previousFrom,
        LocalDate previousTo,
        BigDecimal sales,
        BigDecimal refunded,
        BigDecimal netSales,
        BigDecimal notPaid,
        long orders,
        BigDecimal previousSales,
        BigDecimal previousNetSales,
        long cancelled,
        Waiting waiting,
        boolean byMonth,
        List<Bar> bars,
        List<BestSeller> bestSellers,
        long totalProductViews,
        List<ViewedProduct> mostViewed
) {
    public record ViewedProduct(long id, String name, String slug, long views) {
    }

    public record Waiting(long orders, BigDecimal amount) {
    }

    /** @param start first day of the bar */
    public record Bar(LocalDate start, BigDecimal sales, BigDecimal refunded, BigDecimal netSales, long orders) {
    }

    /** @param left how many can still be sold, null when the goods were taken out of the shop */
    public record BestSeller(
            Long id,
            String name,
            String imageUrl,
            long quantity,
            BigDecimal sales,
            Integer left,
            boolean soldOut,
            boolean runningLow
    ) {
    }
}
