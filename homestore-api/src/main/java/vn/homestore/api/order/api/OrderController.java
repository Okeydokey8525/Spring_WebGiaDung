package vn.homestore.api.order.api;

import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import vn.homestore.api.identity.domain.UserAccount;
import vn.homestore.api.identity.infrastructure.UserAccountRepository;
import vn.homestore.api.order.application.OrderService;

@RestController
@RequestMapping("/api/v1/orders")
public class OrderController {

    private final OrderService orderService;
    private final UserAccountRepository userAccountRepository;

    public OrderController(OrderService orderService, UserAccountRepository userAccountRepository) {
        this.orderService = orderService;
        this.userAccountRepository = userAccountRepository;
    }

    @GetMapping("/{orderNumber}")
    public OrderResponse getOrder(@PathVariable String orderNumber, Authentication authentication) {
        return orderService.getOwnOrder(orderNumber, requireUser(authentication).getId());
    }

    @PostMapping("/lookup")
    public OrderResponse lookupOrder(@Valid @RequestBody OrderLookupRequest request) {
        return orderService.lookupOrder(request.orderNumber(), request.phone());
    }

    @GetMapping("/my-orders")
    public Page<OrderResponse> listMyOrders(
            Authentication authentication,
            @PageableDefault(size = 10) Pageable pageable
    ) {
        return orderService.listMyOrders(requireUser(authentication).getId(), pageable);
    }

    private UserAccount requireUser(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated() || "anonymousUser".equals(authentication.getPrincipal())) {
            throw new AccessDeniedException("Authentication required to view order history");
        }

        return userAccountRepository.findByEmail(authentication.getName())
                .orElseThrow(() -> new AccessDeniedException("User account not found"));
    }
}
