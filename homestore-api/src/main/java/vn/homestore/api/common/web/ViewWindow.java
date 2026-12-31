package vn.homestore.api.common.web;

import vn.homestore.api.common.error.InvalidRequestException;

import java.time.LocalDate;
import java.time.ZoneId;

public enum ViewWindow {
    DAY(1), WEEK(7), MONTH(30);

    private static final ZoneId VIETNAM = ZoneId.of("Asia/Ho_Chi_Minh");
    private final int days;

    ViewWindow(int days) {
        this.days = days;
    }

    public LocalDate firstDay(LocalDate today) {
        return today.minusDays(days - 1L);
    }

    public static LocalDate today() {
        return LocalDate.now(VIETNAM);
    }

    public static ViewWindow parse(String value) {
        return switch (value) {
            case "day" -> DAY;
            case "week" -> WEEK;
            case "month" -> MONTH;
            default -> throw new InvalidRequestException("Chọn kỳ hôm nay, 7 ngày hoặc 30 ngày.");
        };
    }
}
