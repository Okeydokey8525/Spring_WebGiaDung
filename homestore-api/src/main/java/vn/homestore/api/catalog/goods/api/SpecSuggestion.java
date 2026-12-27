package vn.homestore.api.catalog.goods.api;

import java.util.List;

/** @param values what the shop has written for this spec before, most used first */
public record SpecSuggestion(String name, List<String> values) {
}
