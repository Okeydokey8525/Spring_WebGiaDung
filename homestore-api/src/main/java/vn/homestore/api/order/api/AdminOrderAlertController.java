package vn.homestore.api.order.api;

import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import vn.homestore.api.order.infrastructure.OrderAlertRepository;

@RestController
public class AdminOrderAlertController {
    private final OrderAlertRepository alerts;

    public AdminOrderAlertController(OrderAlertRepository alerts) {
        this.alerts = alerts;
    }

    @GetMapping("/api/v1/admin/orders/alerts")
    public ResponseEntity<OrderAlertRepository.Pending> pending() {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(alerts.pending());
    }
}
