package vn.homestore.api.order.api;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import vn.homestore.api.order.application.OrderReturnService;

@RestController
@RequestMapping("/api/v1/admin/orders/{orderId}/returns")
public class AdminOrderReturnController {
    private final OrderReturnService returns;

    public AdminOrderReturnController(OrderReturnService returns) {
        this.returns = returns;
    }

    @GetMapping
    public OrderReturnsResponse get(@PathVariable long orderId) {
        return returns.get(orderId);
    }

    @GetMapping("/sku")
    public OrderReturnsResponse.Replacement replacement(@PathVariable long orderId,
                                                         @RequestParam @NotBlank @Size(max = 80) String sku) {
        return returns.replacement(orderId, sku);
    }

    @PostMapping
    public OrderReturnsResponse open(@PathVariable long orderId, @Valid @RequestBody OrderReturnRequests.Open body) {
        return returns.open(orderId, body);
    }

    @PutMapping("/{returnId}/inspection")
    public OrderReturnsResponse inspect(@PathVariable long orderId, @PathVariable long returnId,
                                         @Valid @RequestBody OrderReturnRequests.Inspection body) {
        return returns.inspect(orderId, returnId, body);
    }

    @PutMapping("/{returnId}/refund")
    public OrderReturnsResponse refund(@PathVariable long orderId, @PathVariable long returnId,
                                        @Valid @RequestBody OrderReturnRequests.Refund body) {
        return returns.refund(orderId, returnId, body.amount());
    }

    @PutMapping("/{returnId}/exchange")
    public OrderReturnsResponse exchange(@PathVariable long orderId, @PathVariable long returnId,
                                          @Valid @RequestBody OrderReturnRequests.Exchange body) {
        return returns.exchange(orderId, returnId, body);
    }

    @PutMapping("/{returnId}/cancel")
    public OrderReturnsResponse cancel(@PathVariable long orderId, @PathVariable long returnId) {
        return returns.cancel(orderId, returnId);
    }
}
