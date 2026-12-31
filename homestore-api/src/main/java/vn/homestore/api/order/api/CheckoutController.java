package vn.homestore.api.order.api;

import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import vn.homestore.api.cart.api.CartController;
import vn.homestore.api.cart.api.CartResponse;
import vn.homestore.api.cart.application.CartService;
import vn.homestore.api.common.web.PublicRequestLimits;
import vn.homestore.api.identity.domain.UserAccount;
import vn.homestore.api.identity.infrastructure.UserAccountRepository;
import vn.homestore.api.order.application.OrderService;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/checkout")
public class CheckoutController {
    private static final String CHECKOUT_SESSION = CheckoutController.class.getName();

    private final OrderService orderService;
    private final CartService cartService;
    private final UserAccountRepository userAccountRepository;
    private final PublicRequestLimits limits;

    public CheckoutController(
            OrderService orderService, CartService cartService, UserAccountRepository userAccountRepository,
            PublicRequestLimits limits) {
        this.orderService = orderService;
        this.cartService = cartService;
        this.userAccountRepository = userAccountRepository;
        this.limits = limits;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public OrderResponse checkout(
            @Valid @RequestBody CheckoutRequest request,
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse,
            Authentication authentication
    ) {
        limits.use("checkout-network", httpRequest.getRemoteAddr(), 200);
        String sessionToken = resolveSessionToken(httpRequest);
        Long userId = resolveUserId(authentication);
        String checkoutSession = null;
        if (userId == null && request.checkoutKey() != null) {
            var session = httpRequest.getSession();
            synchronized (session) {
                checkoutSession = (String) session.getAttribute(CHECKOUT_SESSION);
                if (checkoutSession == null) {
                    checkoutSession = UUID.randomUUID().toString();
                    session.setAttribute(CHECKOUT_SESSION, checkoutSession);
                }
            }
        }
        return orderService.checkout(sessionToken, userId, checkoutSession, request);
    }

    /** The item of "Mua ngay" at today's price, in the same shape as a cart. */
    @GetMapping("/item")
    public CartResponse previewItem(@Valid CheckoutRequest.BuyNow item) {
        return cartService.previewItem(item.variantId(), item.quantity());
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
