package vn.homestore.api.catalog.goods.api;

import jakarta.validation.constraints.NotNull;

public record OnSaleRequest(@NotNull Boolean onSale) {
}
