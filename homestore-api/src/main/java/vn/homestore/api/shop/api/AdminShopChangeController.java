package vn.homestore.api.shop.api;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import vn.homestore.api.shop.domain.ShopChangeKind;
import vn.homestore.api.shop.infrastructure.ShopChangeLog;

/** Owners only, see SecurityConfig. */
@RestController
@RequestMapping("/api/v1/admin/changes")
public class AdminShopChangeController {

    private static final int MAX_SIZE = 100;

    private final ShopChangeLog changeLog;

    public AdminShopChangeController(ShopChangeLog changeLog) {
        this.changeLog = changeLog;
    }

    @GetMapping
    public ShopChangesResponse find(
            @RequestParam(required = false) ShopChangeKind kind,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "30") int size
    ) {
        return changeLog.find(kind, Math.max(page, 0), Math.min(Math.max(size, 1), MAX_SIZE));
    }
}
