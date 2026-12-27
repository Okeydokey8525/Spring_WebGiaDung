package vn.homestore.api.shop.api;

import vn.homestore.api.shop.domain.ShopChangeKind;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record ShopChangesResponse(List<Change> items, long total) {

    /**
     * @param targetId product, order or promotion, by kind; a deleted promotion no longer opens
     * @param oldValue price or stock before; null for the other kinds
     */
    public record Change(
            Long id,
            ShopChangeKind kind,
            String actorName,
            String subject,
            Long targetId,
            BigDecimal oldValue,
            BigDecimal newValue,
            LocalDateTime changedAt
    ) {
    }
}
