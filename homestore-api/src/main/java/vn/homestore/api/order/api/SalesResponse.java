package vn.homestore.api.order.api;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/**
 * Money here is the price of the goods: shipping fees go to the carrier. An order counts from the day it was placed,
 * once the shop has confirmed it, and stops counting if it is cancelled.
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
        BigDecimal notPaid,
        long orders,
        BigDecimal previousSales,
        long cancelled,
        Waiting waiting,
        boolean byMonth,
        List<Bar> bars,
        List<BestSeller> bestSellers
) {

    public record Waiting(long orders, BigDecimal amount) {
    }

    /** @param start first day of the bar */
    public record Bar(LocalDate start, BigDecimal sales, long orders) {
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
