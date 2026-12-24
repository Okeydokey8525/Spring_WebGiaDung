package vn.homestore.api.catalog.product.api;

import java.math.BigDecimal;

/**
 * How the search text was understood, so the page can say it back to the customer.
 *
 * @param words      what was looked for, blank when the text only gave a price or an order
 * @param minPrice   lowest price the customer asked for, null when none
 * @param discounted the customer asked for goods at a reduced price
 */
public record SearchReadingResponse(
        String words, BigDecimal minPrice, BigDecimal maxPrice, boolean discounted, Match match) {

    public enum Match {
        /** Everything the customer asked for. */
        EXACT,
        /** Nothing has all the words; these share the first one and as many others as possible. */
        SIMILAR,
        /** The goods exist, but not at the price asked for. */
        OTHER_PRICE,
        /** The goods exist, but none of them is reduced right now. */
        NOT_DISCOUNTED,
        /** The customer asked for goods in stock, but these are all sold out. */
        SOLD_OUT
    }
}
