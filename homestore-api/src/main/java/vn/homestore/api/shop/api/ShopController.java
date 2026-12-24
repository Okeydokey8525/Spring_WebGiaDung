package vn.homestore.api.shop.api;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import vn.homestore.api.shop.application.ShopSettingsService;

@RestController
@RequestMapping("/api/v1/shop")
public class ShopController {

    private final ShopSettingsService shopSettingsService;

    public ShopController(ShopSettingsService shopSettingsService) {
        this.shopSettingsService = shopSettingsService;
    }

    @GetMapping
    public PublicShopResponse get() {
        return shopSettingsService.publicInfo();
    }
}
