package vn.homestore.api.order.api;

import java.util.List;

/**
 * Helps the shop work out the shipping fee.
 *
 * @param grams      weight of the goods that have been weighed
 * @param notWeighed names of the goods in this order that have no weight yet
 */
public record PackageWeightResponse(long grams, List<String> notWeighed) {
}
