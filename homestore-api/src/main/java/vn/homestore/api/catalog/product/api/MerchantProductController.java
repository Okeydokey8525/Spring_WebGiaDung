package vn.homestore.api.catalog.product.api;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import vn.homestore.api.catalog.product.application.PublicProductService;
import vn.homestore.api.shop.application.ShopSettingsService;

import java.util.List;

@RestController
public class MerchantProductController {
    private final PublicProductService products;
    private final ShopSettingsService shop;

    public MerchantProductController(PublicProductService products, ShopSettingsService shop) {
        this.products = products;
        this.shop = shop;
    }

    @GetMapping("/api/v1/admin/goods/google")
    public Audit audit(@RequestParam(defaultValue = "0") @Min(0) long after) {
        return new Audit(shop.isOrderingOpen(), products.merchantAudit(after, 51));
    }

    public record Audit(boolean orderingOpen, List<MerchantProductResponse> offers) {}

    @GetMapping("/api/v1/merchant/products")
    public List<MerchantProductResponse> list(
            @RequestParam(defaultValue = "0") @Min(0) long after,
            @RequestParam(defaultValue = "250") @Min(1) @Max(500) int size
    ) {
        if (!shop.isOrderingOpen()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Shop đang tạm ngưng nhận đơn");
        }
        return products.merchantProducts(after, size);
    }
}
