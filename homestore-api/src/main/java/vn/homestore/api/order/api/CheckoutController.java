package vn.homestore.api.order.api;

import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import vn.homestore.api.cart.api.CartController;
import vn.homestore.api.identity.domain.UserAccount;
import vn.homestore.api.identity.infrastructure.UserAccountRepository;
import vn.homestore.api.order.application.OrderService;

@RestController
@RequestMapping("/api/v1/checkout")
public class CheckoutController {

    private final OrderService orderService;
    private final UserAccountRepository userAccountRepository;

    public CheckoutController(OrderService orderService, UserAccountRepository userAccountRepository) {
        this.orderService = orderService;
        this.userAccountRepository = userAccountRepository;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public OrderResponse checkout(
            @Valid @RequestBody CheckoutRequest request,
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse,
            Authentication authentication
    ) {
        String sessionToken = resolveSessionToken(httpRequest);
        Long userId = resolveUserId(authentication);
        return orderService.checkout(sessionToken, userId, request);
    }

    private String resolveSessionToken(HttpServletRequest request) {
        String headerToken = request.getHeader(CartController.CART_TOKEN_HEADER);
        if (headerToken != null && !headerToken.isBlank()) {
            return headerToken.trim();
        }

        if (request.getCookies() != null) {
            for (Cookie cookie : request.getCookies()) {
                if (CartController.CART_COOKIE_NAME.equals(cookie.getName()) && cookie.getValue() != null) {
                    return cookie.getValue().trim();
                }
            }
        }

        return null;
    }

    private Long resolveUserId(Authentication authentication) {
        if (authentication != null && authentication.isAuthenticated() && !"anonymousUser".equals(authentication.getPrincipal())) {
            return userAccountRepository.findByEmail(authentication.getName())
                    .map(UserAccount::getId)
                    .orElse(null);
        }
        return null;
    }
}
