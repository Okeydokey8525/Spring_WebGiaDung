package vn.homestore.api.cart.application;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.homestore.api.cart.api.AddToCartRequest;
import vn.homestore.api.cart.api.CartItemResponse;
import vn.homestore.api.cart.api.CartResponse;
import vn.homestore.api.cart.api.UpdateCartItemRequest;
import vn.homestore.api.cart.domain.Cart;
import vn.homestore.api.cart.domain.CartItem;
import vn.homestore.api.cart.infrastructure.CartItemRepository;
import vn.homestore.api.cart.infrastructure.CartRepository;
import vn.homestore.api.catalog.media.domain.ProductMedia;
import vn.homestore.api.catalog.media.infrastructure.ProductMediaRepository;
import vn.homestore.api.catalog.product.api.PublicVariantAttributeValueResponse;
import vn.homestore.api.catalog.product.domain.Product;
import vn.homestore.api.catalog.product.domain.ProductStatus;
import vn.homestore.api.catalog.product.infrastructure.ProductRepository;
import vn.homestore.api.catalog.product.infrastructure.PublicProductAttributeQueryService;
import vn.homestore.api.catalog.promotion.application.PriceService;
import vn.homestore.api.catalog.promotion.domain.Offer;
import vn.homestore.api.catalog.variant.domain.ProductVariant;
import vn.homestore.api.catalog.variant.domain.VariantStatus;
import vn.homestore.api.catalog.variant.infrastructure.ProductVariantRepository;
import vn.homestore.api.common.error.InvalidRequestException;
import vn.homestore.api.common.error.ResourceNotFoundException;
import vn.homestore.api.inventory.domain.InventoryItem;
import vn.homestore.api.inventory.domain.InventoryStatus;
import vn.homestore.api.inventory.infrastructure.InventoryRepository;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@Transactional
public class CartService {

    private final CartRepository cartRepository;
    private final CartItemRepository cartItemRepository;
    private final ProductVariantRepository variantRepository;
    private final ProductRepository productRepository;
    private final ProductMediaRepository mediaRepository;
    private final InventoryRepository inventoryRepository;
    private final PublicProductAttributeQueryService attributeQueryService;
    private final PriceService priceService;

    public CartService(
            CartRepository cartRepository,
            CartItemRepository cartItemRepository,
            ProductVariantRepository variantRepository,
            ProductRepository productRepository,
            ProductMediaRepository mediaRepository,
            InventoryRepository inventoryRepository,
            PublicProductAttributeQueryService attributeQueryService,
            PriceService priceService
    ) {
        this.cartRepository = cartRepository;
        this.cartItemRepository = cartItemRepository;
        this.variantRepository = variantRepository;
        this.productRepository = productRepository;
        this.mediaRepository = mediaRepository;
        this.inventoryRepository = inventoryRepository;
        this.attributeQueryService = attributeQueryService;
        this.priceService = priceService;
    }

    public Cart getOrCreateCartEntity(String sessionToken, Long userId) {
        if (userId != null) {
            Optional<Cart> userCart = cartRepository.findByUserId(userId);
            if (userCart.isPresent()) {
                return userCart.get();
            }

            if (sessionToken != null && !sessionToken.isBlank()) {
                Optional<Cart> guestCart = cartRepository.findBySessionToken(sessionToken);
                if (guestCart.isPresent()) {
                    Cart cart = guestCart.get();
                    cart.linkUser(userId);
                    return cartRepository.save(cart);
                }
            }

            String token = sessionToken != null && !sessionToken.isBlank() ? sessionToken : UUID.randomUUID().toString();
            return cartRepository.save(new Cart(token, userId, "VND"));
        }

        if (sessionToken != null && !sessionToken.isBlank()) {
            return cartRepository.findBySessionToken(sessionToken)
                    .orElseGet(() -> cartRepository.save(new Cart(sessionToken, null, "VND")));
        }

        String newToken = UUID.randomUUID().toString();
        return cartRepository.save(new Cart(newToken, null, "VND"));
    }

    @Transactional(readOnly = true)
    public CartResponse getCart(String sessionToken, Long userId) {
        Optional<Cart> cartOpt = findCart(sessionToken, userId);
        if (cartOpt.isEmpty()) {
            return CartResponse.empty(sessionToken, userId);
        }
        return mapToCartResponse(cartOpt.get());
    }

    /** One item bought directly, priced like a cart line. The customer's own cart is neither read nor changed. */
    @Transactional(readOnly = true)
    public CartResponse previewItem(Long variantId, int quantity) {
        ProductVariant variant = variantRepository.findById(variantId)
                .filter(found -> found.getStatus() == VariantStatus.ACTIVE)
                .orElseThrow(() -> new ResourceNotFoundException("Món này không còn bán."));
        productRepository.findById(variant.getProductId())
                .filter(found -> found.getStatus() == ProductStatus.ACTIVE)
                .orElseThrow(() -> new ResourceNotFoundException("Món này không còn bán."));
        return describe(CartResponse.empty(null, null),
                List.of(new CartItem(null, variantId, quantity, variant.getPrice())));
    }

    /** Prices a selection without creating a cart or changing any stored cart. */
    @Transactional(readOnly = true)
    public List<CartItemResponse> quoteVndItems(Map<Long, Integer> quantities) {
        Map<Long, ProductVariant> variants = loadVariants(quantities.keySet());
        List<CartItem> rows = quantities.entrySet().stream()
                .filter(entry -> variants.containsKey(entry.getKey()))
                .filter(entry -> "VND".equals(variants.get(entry.getKey()).getCurrency()))
                .map(entry -> new CartItem(null, entry.getKey(), entry.getValue(), BigDecimal.ZERO)).toList();
        if (rows.isEmpty()) return List.of();
        return describe(CartResponse.empty(null, null), rows, variants).items();
    }

    /** Serialises checkouts of one cart; must run inside the checkout transaction. */
    public void lockForCheckout(String sessionToken, Long userId) {
        findCart(sessionToken, userId).ifPresent(cart -> cartRepository.findByIdForUpdate(cart.getId()));
    }

    public CartResponse addItem(String sessionToken, Long userId, AddToCartRequest request) {
        Cart cart = cartForChange(sessionToken, userId);

        ProductVariant variant = variantRepository.findById(request.variantId())
                .orElseThrow(() -> new ResourceNotFoundException("Món này không còn bán."));

        if (variant.getStatus() != VariantStatus.ACTIVE) {
            throw new InvalidRequestException("Loại này shop đang ngừng bán.");
        }

        Product product = productRepository.findById(variant.getProductId())
                .orElseThrow(() -> new ResourceNotFoundException("Món này không còn bán."));

        if (product.getStatus() != ProductStatus.ACTIVE) {
            throw new InvalidRequestException("Món này shop đang ngừng bán.");
        }

        Optional<CartItem> existingItemOpt = cartItemRepository.findByCartIdAndVariantId(cart.getId(), variant.getId());
        int currentQtyInCart = existingItemOpt.map(CartItem::getQuantity).orElse(0);
        int targetQty = currentQtyInCart + request.quantity();

        validateStockAvailability(variant.getId(), targetQty);

        BigDecimal unitPrice = priceService.offersToday(List.of(variant)).get(variant.getId()).price();
        if (existingItemOpt.isPresent()) {
            CartItem item = existingItemOpt.get();
            item.addQuantity(request.quantity());
            item.updateUnitPrice(unitPrice);
            cartItemRepository.save(item);
        } else {
            CartItem item = new CartItem(cart.getId(), variant.getId(), request.quantity(), unitPrice);
            cartItemRepository.save(item);
        }

        cart.touch();
        cartRepository.save(cart);
        return mapToCartResponse(cart);
    }

    public CartResponse updateItem(String sessionToken, Long userId, Long itemId, UpdateCartItemRequest request) {
        Cart cart = cartForChange(sessionToken, userId);

        CartItem item = cartItemRepository.findByIdAndCartId(itemId, cart.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Cart item not found"));

        if (request.quantity() <= 0) {
            cartItemRepository.delete(item);
        } else {
            validateStockAvailability(item.getVariantId(), request.quantity());
            item.updateQuantity(request.quantity());
            cartItemRepository.save(item);
        }

        cart.touch();
        cartRepository.save(cart);
        return mapToCartResponse(cart);
    }

    public CartResponse removeItem(String sessionToken, Long userId, Long itemId) {
        Cart cart = cartForChange(sessionToken, userId);
        cartItemRepository.deleteByIdAndCartId(itemId, cart.getId());
        cart.touch();
        cartRepository.save(cart);
        return mapToCartResponse(cart);
    }

    public CartResponse clearCart(String sessionToken, Long userId) {
        Cart cart = cartForChange(sessionToken, userId);
        cartItemRepository.deleteAllByCartId(cart.getId());
        cart.touch();
        cartRepository.save(cart);
        return mapToCartResponse(cart);
    }

    public void removePurchasedItems(Long cartId, List<Long> itemIds) {
        cartItemRepository.deleteAllByCartIdAndIdIn(cartId, itemIds);
    }

    private Cart cartForChange(String sessionToken, Long userId) {
        Cart cart = getOrCreateCartEntity(sessionToken, userId);
        cartRepository.findByIdForUpdate(cart.getId());
        return cart;
    }

    private Optional<Cart> findCart(String sessionToken, Long userId) {
        if (userId != null) {
            Optional<Cart> userCart = cartRepository.findByUserId(userId);
            if (userCart.isPresent()) {
                return userCart;
            }
        }
        if (sessionToken != null && !sessionToken.isBlank()) {
            return cartRepository.findBySessionToken(sessionToken);
        }
        return Optional.empty();
    }

    private void validateStockAvailability(Long variantId, int requestedQuantity) {
        Optional<InventoryItem> invOpt = inventoryRepository.findByVariantId(variantId);
        if (invOpt.isPresent()) {
            InventoryItem inv = invOpt.get();
            if (!inv.isAllowBackorder() && inv.getAvailableQuantity() < requestedQuantity) {
                int left = inv.getAvailableQuantity();
                throw new InvalidRequestException(left > 0
                        ? "Shop chỉ còn " + left + " món này, tính cả số đã có trong giỏ."
                        : "Món này vừa hết hàng.");
            }
        }
    }

    private CartResponse mapToCartResponse(Cart cart) {
        CartResponse empty = new CartResponse(cart.getId(), cart.getSessionToken(), cart.getUserId(),
                cart.getCurrency(), 0, BigDecimal.ZERO, List.of());
        List<CartItem> items = cartItemRepository.findAllByCartIdOrderByCreatedAtAsc(cart.getId());
        return items.isEmpty() ? empty : describe(empty, items);
    }

    private CartResponse describe(CartResponse cart, List<CartItem> items) {
        List<Long> variantIds = items.stream().map(CartItem::getVariantId).toList();
        return describe(cart, items, loadVariants(variantIds));
    }

    private Map<Long, ProductVariant> loadVariants(Iterable<Long> variantIds) {
        return variantRepository.findAllById(variantIds).stream()
                .collect(Collectors.toMap(ProductVariant::getId, v -> v));
    }

    private CartResponse describe(CartResponse cart, List<CartItem> items, Map<Long, ProductVariant> variantMap) {
        List<Long> variantIds = items.stream().map(CartItem::getVariantId).toList();
        Map<Long, Offer> offers = priceService.offersToday(variantMap.values());

        List<Long> productIds = variantMap.values().stream().map(ProductVariant::getProductId).distinct().toList();
        Map<Long, Product> productMap = productRepository.findAllById(productIds).stream()
                .collect(Collectors.toMap(Product::getId, p -> p));

        Map<Long, List<ProductMedia>> mediaMap = mediaRepository.findAllByProductIdIn(productIds).stream()
                .collect(Collectors.groupingBy(ProductMedia::getProductId));

        Map<Long, InventoryItem> inventoryMap = inventoryRepository.findAllByVariantIdIn(variantIds).stream()
                .collect(Collectors.toMap(InventoryItem::getVariantId, i -> i));

        Map<Long, List<PublicVariantAttributeValueResponse>> variantAttrMap = attributeQueryService.getVariantAttributes(variantIds);

        List<CartItemResponse> itemResponses = new ArrayList<>();
        int totalItemCount = 0;
        BigDecimal subtotal = BigDecimal.ZERO;

        for (CartItem item : items) {
            ProductVariant variant = variantMap.get(item.getVariantId());
            if (variant == null) {
                continue;
            }

            Product product = productMap.get(variant.getProductId());
            String productName = product != null ? product.getName() : "Sản phẩm";
            String productSlug = product != null ? product.getSlug() : "";

            List<ProductMedia> mediaList = mediaMap.getOrDefault(variant.getProductId(), List.of());
            String thumbnailUrl = mediaList.stream()
                    .filter(m -> m.getVariantId() != null && m.getVariantId().equals(variant.getId()))
                    .findFirst()
                    .or(() -> mediaList.stream().filter(ProductMedia::isPrimary).findFirst())
                    .or(() -> mediaList.stream().findFirst())
                    .map(ProductMedia::getUrl)
                    .orElse(null);

            InventoryItem inv = inventoryMap.get(variant.getId());
            int availableQty = inv != null ? inv.getAvailableQuantity() : 999;
            boolean onSale = variant.getStatus() == VariantStatus.ACTIVE
                    && product != null && product.getStatus() == ProductStatus.ACTIVE;
            boolean inStock = onSale && (inv == null || inv.getStatus() != InventoryStatus.OUT_OF_STOCK);

            // Always the current price: the one stored on the cart item may be days old.
            Offer offer = offers.get(variant.getId());
            BigDecimal unitPrice = offer.price();
            BigDecimal lineTotal = unitPrice.multiply(BigDecimal.valueOf(item.getQuantity()));
            totalItemCount += item.getQuantity();
            subtotal = subtotal.add(lineTotal);

            List<PublicVariantAttributeValueResponse> attrs = variantAttrMap.getOrDefault(variant.getId(), List.of());

            itemResponses.add(new CartItemResponse(
                    item.getId(),
                    variant.getId(),
                    variant.getProductId(),
                    productName,
                    productSlug,
                    variant.getTitle(),
                    variant.getSku(),
                    thumbnailUrl,
                    unitPrice,
                    offer.oldPrice(),
                    item.getQuantity(),
                    lineTotal,
                    inStock,
                    availableQty,
                    attrs
            ));
        }

        return new CartResponse(
                cart.id(),
                cart.sessionToken(),
                cart.userId(),
                cart.currency(),
                totalItemCount,
                subtotal,
                itemResponses
        );
    }
}
