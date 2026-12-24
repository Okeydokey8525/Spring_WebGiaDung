package vn.homestore.api.catalog.promotion.api;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import vn.homestore.api.catalog.promotion.application.PromotionService;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/v1/admin/promotions")
public class AdminPromotionController {

    private final PromotionService promotionService;

    public AdminPromotionController(PromotionService promotionService) {
        this.promotionService = promotionService;
    }

    @GetMapping
    public List<PromotionResponse> list() {
        return promotionService.list(LocalDate.now());
    }

    @GetMapping("/{id}")
    public PromotionResponse get(@PathVariable Long id) {
        return promotionService.get(id, LocalDate.now());
    }

    /** Goods to add to a promotion: one product, or everything on sale in a category. */
    @GetMapping("/goods")
    public List<PromotionGoodsResponse> goods(
            @RequestParam(required = false) Long productId,
            @RequestParam(required = false) Long categoryId
    ) {
        return promotionService.goods(productId, categoryId);
    }

    @GetMapping("/slow-goods")
    public List<PromotionGoodsResponse> slowGoods() {
        return promotionService.slowGoods(LocalDate.now());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public PromotionResponse create(@Valid @RequestBody SavePromotionRequest request) {
        return promotionService.create(request, LocalDate.now());
    }

    @PutMapping("/{id}")
    public PromotionResponse update(@PathVariable Long id, @Valid @RequestBody SavePromotionRequest request) {
        return promotionService.update(id, request, LocalDate.now());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        promotionService.delete(id);
    }
}
