package vn.homestore.api.shop.api;

import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import vn.homestore.api.shop.application.ShopSettingsService;

@RestController
@RequestMapping("/api/v1/admin/shop")
public class AdminShopController {

    private final ShopSettingsService shopSettingsService;

    public AdminShopController(ShopSettingsService shopSettingsService) {
        this.shopSettingsService = shopSettingsService;
    }

    @GetMapping
    public ShopSettingsResponse get() {
        return shopSettingsService.get();
    }

    @PutMapping
    public ShopSettingsResponse save(@Valid @RequestBody SaveShopSettingsRequest request) {
        return shopSettingsService.save(request);
    }

    /** Apart from the form, so saving an address never opens or closes the shop. */
    @PutMapping("/ordering")
    public ShopSettingsResponse switchOrdering(@Valid @RequestBody SwitchOrderingRequest request) {
        return shopSettingsService.switchOrdering(request.isOpen());
    }
}
