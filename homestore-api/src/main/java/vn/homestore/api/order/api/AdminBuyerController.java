package vn.homestore.api.order.api;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import vn.homestore.api.order.infrastructure.BuyerRepository;

@RestController
@RequestMapping("/api/v1/admin/customers/buyers")
public class AdminBuyerController {

    private static final int MAX_SIZE = 100;

    private final BuyerRepository buyers;

    public AdminBuyerController(BuyerRepository buyers) {
        this.buyers = buyers;
    }

    @GetMapping
    public BuyersResponse find(
            @RequestParam(defaultValue = "") String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "30") int size
    ) {
        return buyers.find(q, Math.max(page, 0), Math.min(Math.max(size, 1), MAX_SIZE));
    }
}
