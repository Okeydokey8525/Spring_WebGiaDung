package vn.homestore.api.catalog.product.application;

import vn.homestore.api.common.error.InvalidRequestException;
import vn.homestore.api.common.web.ViewWindow;

import java.util.Arrays;

public enum ProductSort {
    /** Best match first when there is a search text, otherwise newest first. */
    DEFAULT("default"),
    BEST_SELLING("best-selling"),
    VIEWS_DAY("views-day", ViewWindow.DAY),
    VIEWS_WEEK("views-week", ViewWindow.WEEK),
    VIEWS_MONTH("views-month", ViewWindow.MONTH),
    BIGGEST_DISCOUNT("discount"),
    PRICE_ASC("price-asc"),
    PRICE_DESC("price-desc"),
    NAME_ASC("name-asc");

    private final String key;
    private final ViewWindow viewWindow;

    ProductSort(String key) {
        this(key, null);
    }

    ProductSort(String key, ViewWindow viewWindow) {
        this.key = key;
        this.viewWindow = viewWindow;
    }

    public ViewWindow viewWindow() { return viewWindow; }

    public static ProductSort fromKey(String key) {
        return Arrays.stream(values())
                .filter(sort -> sort.key.equals(key))
                .findFirst()
                .orElseThrow(() -> new InvalidRequestException("Unknown product sort"));
    }
}
