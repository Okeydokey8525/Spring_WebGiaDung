package vn.homestore.api.catalog.product.application;

import vn.homestore.api.common.error.InvalidRequestException;

import java.util.Arrays;

public enum ProductSort {
    /** Best match first when there is a search text, otherwise newest first. */
    DEFAULT("default"),
    BEST_SELLING("best-selling"),
    BIGGEST_DISCOUNT("discount"),
    PRICE_ASC("price-asc"),
    PRICE_DESC("price-desc"),
    NAME_ASC("name-asc");

    private final String key;

    ProductSort(String key) {
        this.key = key;
    }

    public static ProductSort fromKey(String key) {
        return Arrays.stream(values())
                .filter(sort -> sort.key.equals(key))
                .findFirst()
                .orElseThrow(() -> new InvalidRequestException("Unknown product sort"));
    }
}
