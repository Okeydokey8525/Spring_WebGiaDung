package vn.homestore.api.order.api;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import vn.homestore.api.order.application.FailedDeliveryService;

import java.util.List;

@RestController
@RequestMapping("/api/v1/admin/orders/{orderId}/failed-delivery")
public class AdminFailedDeliveryController {
    private final FailedDeliveryService failures;

    public AdminFailedDeliveryController(FailedDeliveryService failures) {
        this.failures = failures;
    }

    @GetMapping
    public ResponseEntity<FailedDeliveryResponse> get(@PathVariable long orderId) {
        return failures.get(orderId).map(ResponseEntity::ok).orElseGet(() -> ResponseEntity.noContent().build());
    }

    @PutMapping("/report")
    public FailedDeliveryResponse report(@PathVariable long orderId) {
        return failures.report(orderId);
    }

    @PutMapping("/receive")
    public FailedDeliveryResponse receive(@PathVariable long orderId) {
        return failures.receive(orderId);
    }

    @PutMapping("/inspection")
    public FailedDeliveryResponse inspect(@PathVariable long orderId, @Valid @RequestBody Inspection body) {
        return failures.inspect(orderId, body.note(), body.items().stream().map(item ->
                new FailedDeliveryResponse.Line(item.orderItemId(), item.sellableQuantity(), item.damagedQuantity()))
                .toList());
    }

    public record Inspection(@Size(max = 400) String note, @NotEmpty List<@NotNull @Valid Item> items) {}

    public record Item(@NotNull @Positive Long orderItemId,
                       @NotNull @PositiveOrZero Integer sellableQuantity,
                       @NotNull @PositiveOrZero Integer damagedQuantity) {}
}
