package vn.homestore.api.catalog.promotion.api;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import vn.homestore.api.catalog.promotion.application.PromotionService;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/v1/promotions")
public class PromotionController {

    private final PromotionService promotionService;

    public PromotionController(PromotionService promotionService) {
        this.promotionService = promotionService;
    }

    /** The one that ends first comes first. The goods are in {@code /products?discounted=true}. */
    @GetMapping
    public List<PublicPromotionResponse> running() {
        return promotionService.running(LocalDate.now());
    }
}
