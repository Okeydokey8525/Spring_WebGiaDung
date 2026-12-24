package vn.homestore.api.catalog.promotion.application;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.homestore.api.catalog.promotion.domain.Offer;
import vn.homestore.api.catalog.promotion.infrastructure.PromotionGoodsRepository;
import vn.homestore.api.catalog.promotion.infrastructure.PromotionGoodsRepository.PromotionPrice;
import vn.homestore.api.catalog.variant.domain.ProductVariant;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Collection;
import java.util.HashMap;
import java.util.Map;

/**
 * The one place that says what a customer pays today. Product pages, the cart and checkout must all ask here;
 * {@code ProductSearchRepository} applies the same rule in SQL to filter and sort.
 */
@Service
@Transactional(readOnly = true)
public class PriceService {

    private final PromotionGoodsRepository repository;

    public PriceService(PromotionGoodsRepository repository) {
        this.repository = repository;
    }

    /** One offer for every variant given, keyed by variant id. */
    public Map<Long, Offer> offersToday(Collection<ProductVariant> variants) {
        Map<Long, PromotionPrice> promotions = repository.findRunningPrices(
                variants.stream().map(ProductVariant::getId).toList(), LocalDate.now());
        Map<Long, Offer> offers = new HashMap<>();
        variants.forEach(variant -> offers.put(variant.getId(), offer(variant, promotions.get(variant.getId()))));
        return offers;
    }

    /** During a promotion the crossed-out price is the shop's normal price, not an older and higher one. */
    private static Offer offer(ProductVariant variant, PromotionPrice promotion) {
        if (promotion != null) {
            return new Offer(promotion.price(), variant.getPrice(), promotion.endsOn());
        }
        BigDecimal old = variant.getCompareAtPrice();
        return new Offer(
                variant.getPrice(), old != null && old.compareTo(variant.getPrice()) > 0 ? old : null, null);
    }
}
