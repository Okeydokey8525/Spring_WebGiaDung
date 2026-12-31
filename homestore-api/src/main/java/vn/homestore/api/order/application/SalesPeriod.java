package vn.homestore.api.order.application;

import java.time.LocalDate;
import java.util.Locale;

public enum SalesPeriod {
    DAY, WEEK, LAST_30_DAYS, MONTH, LAST_MONTH, YEAR;

    /** Dates run from the first to just before the second. The previous range covers the same stretch of time. */
    public record Range(LocalDate from, LocalDate to, LocalDate previousFrom, LocalDate previousTo) {
    }

    /** An unknown name shows this month. */
    public static SalesPeriod from(String name) {
        for (SalesPeriod period : values()) {
            if (period.name().equals(name.toUpperCase(Locale.ROOT).replace('-', '_'))) {
                return period;
            }
        }
        return MONTH;
    }

    public Range on(LocalDate today) {
        LocalDate tomorrow = today.plusDays(1);
        LocalDate month = today.withDayOfMonth(1);
        LocalDate lastMonth = month.minusMonths(1);
        return switch (this) {
            case DAY -> new Range(today, tomorrow, today.minusDays(1), today);
            case WEEK -> new Range(tomorrow.minusDays(7), tomorrow, tomorrow.minusDays(14), tomorrow.minusDays(7));
            case LAST_30_DAYS -> new Range(tomorrow.minusDays(30), tomorrow,
                    tomorrow.minusDays(60), tomorrow.minusDays(30));
            case MONTH -> {
                // On 31 March the whole of February is compared, never a part of March.
                LocalDate sameDay = lastMonth.plusDays(today.getDayOfMonth());
                yield new Range(month, tomorrow, lastMonth, sameDay.isAfter(month) ? month : sameDay);
            }
            case LAST_MONTH -> new Range(lastMonth, month, lastMonth.minusMonths(1), lastMonth);
            case YEAR -> {
                LocalDate year = today.withDayOfYear(1);
                yield new Range(year, tomorrow, year.minusYears(1), today.minusYears(1).plusDays(1));
            }
        };
    }

    public boolean isByMonth() {
        return this == YEAR;
    }
}
