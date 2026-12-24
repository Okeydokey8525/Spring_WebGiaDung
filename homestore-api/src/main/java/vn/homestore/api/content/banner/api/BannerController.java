package vn.homestore.api.content.banner.api;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import vn.homestore.api.content.banner.application.BannerService;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/v1/banners")
public class BannerController {

    private final BannerService bannerService;

    public BannerController(BannerService bannerService) {
        this.bannerService = bannerService;
    }

    @GetMapping
    public List<PublicBannerResponse> showing() {
        return bannerService.showing(LocalDate.now());
    }
}
