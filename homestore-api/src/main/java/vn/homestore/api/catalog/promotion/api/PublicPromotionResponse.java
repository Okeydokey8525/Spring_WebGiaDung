package vn.homestore.api.catalog.promotion.api;

import java.time.LocalDate;

public record PublicPromotionResponse(String name, LocalDate endsOn) {
}
