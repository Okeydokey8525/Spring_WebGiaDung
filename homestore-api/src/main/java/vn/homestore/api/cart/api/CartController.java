package vn.homestore.api.cart.api;

import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import vn.homestore.api.cart.application.CartService;
import vn.homestore.api.identity.domain.UserAccount;
import vn.homestore.api.identity.infrastructure.UserAccountRepository;

import java.util.Arrays;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/cart")
public class CartController {

    public static final String CART_TOKEN_HEADER = "X-Cart-Token";
    public static final String CART_COOKIE_NAME = "HOMESTORE_CART_TOKEN";

    private final CartService cartService;
    private final UserAccountRepository userAccountRepository;

    public CartController(CartService cartService, UserAccountRepository userAccountRepository) {
        this.cartService = cartService;
        this.userAccountRepository = userAccountRepository;
    }

    @GetMapping
    public CartResponse getCart(
            HttpServletRequest request,
            HttpServletResponse response,
            Authentication authentication
    ) {
        String sessionToken = resolveOrCreateSessionToken(request, response);
        Long userId = resolveUserId(authentication);
        return cartService.getCart(sessionToken, userId);
    }

    @PostMapping("/items")
    public CartResponse addItem(
            @Valid @RequestBody AddToCartRequest body,
            HttpServletRequest request,
            HttpServletResponse response,
            Authentication authentication
    ) {
        String sessionToken = resolveOrCreateSessionToken(request, response);
        Long userId = resolveUserId(authentication);
        return cartService.addItem(sessionToken, userId, body);
    }

    @PutMapping("/items/{itemId}")
    public CartResponse updateItem(
            @PathVariable Long itemId,
            @Valid @RequestBody UpdateCartItemRequest body,
            HttpServletRequest request,
            HttpServletResponse response,
            Authentication authentication
    ) {
        String sessionToken = resolveOrCreateSessionToken(request, response);
        Long userId = resolveUserId(authentication);
        return cartService.updateItem(sessionToken, userId, itemId, body);
    }

    @DeleteMapping("/items/{itemId}")
    public CartResponse removeItem(
            @PathVariable Long itemId,
            HttpServletRequest request,
            HttpServletResponse response,
            Authentication authentication
    ) {
        String sessionToken = resolveOrCreateSessionToken(request, response);
        Long userId = resolveUserId(authentication);
        return cartService.removeItem(sessionToken, userId, itemId);
    }

    @DeleteMapping
    public CartResponse clearCart(
            HttpServletRequest request,
            HttpServletResponse response,
            Authentication authentication
    ) {
        String sessionToken = resolveOrCreateSessionToken(request, response);
        Long userId = resolveUserId(authentication);
        return cartService.clearCart(sessionToken, userId);
    }

    private String resolveOrCreateSessionToken(HttpServletRequest request, HttpServletResponse response) {
        String headerToken = request.getHeader(CART_TOKEN_HEADER);
        if (headerToken != null && !headerToken.isBlank()) {
            response.setHeader(CART_TOKEN_HEADER, headerToken.trim());
            return headerToken.trim();
        }

        if (request.getCookies() != null) {
            for (Cookie cookie : request.getCookies()) {
                if (CART_COOKIE_NAME.equals(cookie.getName()) && cookie.getValue() != null && !cookie.getValue().isBlank()) {
                    response.setHeader(CART_TOKEN_HEADER, cookie.getValue().trim());
                    return cookie.getValue().trim();
                }
            }
        }

        String newToken = UUID.randomUUID().toString();
        response.setHeader(CART_TOKEN_HEADER, newToken);
        Cookie cartCookie = new Cookie(CART_COOKIE_NAME, newToken);
        cartCookie.setPath("/");
        cartCookie.setMaxAge(30 * 24 * 60 * 60); // 30 days
        cartCookie.setHttpOnly(true);
        cartCookie.setSecure(request.isSecure());
        cartCookie.setAttribute("SameSite", "Lax");
        response.addCookie(cartCookie);
        return newToken;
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
