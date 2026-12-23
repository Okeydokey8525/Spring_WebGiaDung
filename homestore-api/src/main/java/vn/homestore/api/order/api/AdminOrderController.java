package vn.homestore.api.order.api;

import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import vn.homestore.api.order.application.OrderService;
import vn.homestore.api.order.application.OrderTab;
import vn.homestore.api.order.domain.OrderStatus;
import vn.homestore.api.order.infrastructure.OrderBoardRepository;

@RestController
@RequestMapping("/api/v1/admin/orders")
public class AdminOrderController {

    private static final int MAX_PAGE_SIZE = 200;

    private final OrderService orderService;
    private final OrderBoardRepository orderBoardRepository;

    public AdminOrderController(OrderService orderService, OrderBoardRepository orderBoardRepository) {
        this.orderService = orderService;
        this.orderBoardRepository = orderBoardRepository;
    }

    @GetMapping("/board")
    public OrderBoardResponse board(
            @RequestParam(defaultValue = "") String q,
            @RequestParam(defaultValue = "todo") String tab,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return orderBoardRepository.find(
                q, OrderTab.from(tab), Math.max(page, 0), Math.min(Math.max(size, 1), MAX_PAGE_SIZE));
    }

    @GetMapping("/{id}/weight")
    public PackageWeightResponse weigh(@PathVariable Long id) {
        return orderBoardRepository.weigh(id);
    }

    @GetMapping
    public Page<OrderResponse> listOrders(
            @RequestParam(required = false) OrderStatus status,
            @PageableDefault(size = 20) Pageable pageable
    ) {
        return orderService.adminListOrders(status, pageable);
    }

    @GetMapping("/{id}")
    public OrderResponse getOrder(@PathVariable Long id) {
        return orderService.adminGetOrder(id);
    }

    /** After the call: the customer agreed, and the fee they agreed to is saved in the same step. */
    @PutMapping("/{id}/confirm")
    public OrderResponse confirm(
            @PathVariable Long id,
            @Valid @RequestBody UpdateShippingFeeRequest request
    ) {
        return orderService.adminConfirmOrder(id, request);
    }

    @PutMapping("/{id}/status")
    public OrderResponse updateOrderStatus(
            @PathVariable Long id,
            @Valid @RequestBody UpdateOrderStatusRequest request
    ) {
        return orderService.adminUpdateOrderStatus(id, request);
    }

    @PutMapping("/{id}/shipping-fee")
    public OrderResponse updateShippingFee(
            @PathVariable Long id,
            @Valid @RequestBody UpdateShippingFeeRequest request
    ) {
        return orderService.adminUpdateShippingFee(id, request);
    }
}
