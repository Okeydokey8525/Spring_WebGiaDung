package vn.homestore.api.order.api;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import vn.homestore.api.order.application.OrderService;

import java.util.List;

@RestController
@RequestMapping("/api/v1/admin/orders/manual")
public class AdminManualOrderController {
    private final OrderService orders;

    public AdminManualOrderController(OrderService orders) {
        this.orders = orders;
    }

    @GetMapping("/items")
    public List<ManualOrderItem> search(@RequestParam @NotBlank @Size(max = 120) String q) {
        return orders.searchManualItems(q.strip());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public OrderResponse create(@Valid @RequestBody ManualOrderRequest request) {
        return orders.createManualOrder(request);
    }
}
