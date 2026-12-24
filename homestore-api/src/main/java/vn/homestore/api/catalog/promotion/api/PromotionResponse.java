package vn.homestore.api.catalog.promotion.api;

import vn.homestore.api.catalog.promotion.domain.PromotionStatus;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

/**
 * @param goods  goods in the promotion that the shop still sells, with their normal prices
 * @param prices price while the promotion runs, by variant id
 */
public record PromotionResponse(
        Long id,
        String name,
        LocalDate startsOn,
        LocalDate endsOn,
        PromotionStatus status,
        List<PromotionGoodsResponse> goods,
        Map<Long, BigDecimal> prices
) {
}
