package vn.homestore.api.order.application;

import tools.jackson.core.JacksonException;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.homestore.api.cart.api.CartItemResponse;
import vn.homestore.api.cart.api.CartResponse;
import vn.homestore.api.cart.application.CartService;
import vn.homestore.api.common.error.InvalidRequestException;
import vn.homestore.api.common.error.ResourceConflictException;
import vn.homestore.api.common.error.ResourceNotFoundException;
import vn.homestore.api.common.text.PhoneNumbers;
import vn.homestore.api.inventory.api.AdjustStockRequest;
import vn.homestore.api.inventory.application.InventoryService;
import vn.homestore.api.order.api.CheckoutRequest;
import vn.homestore.api.order.api.OrderItemResponse;
import vn.homestore.api.order.api.OrderResponse;
import vn.homestore.api.order.api.UpdateOrderStatusRequest;
import vn.homestore.api.order.api.UpdateShippingFeeRequest;
import vn.homestore.api.order.domain.Order;
import vn.homestore.api.order.domain.OrderItem;
import vn.homestore.api.order.domain.OrderStatus;
import vn.homestore.api.order.domain.PaymentStatus;
import vn.homestore.api.order.infrastructure.OrderItemRepository;
import vn.homestore.api.order.infrastructure.OrderRepository;
import vn.homestore.api.shop.application.ShopSettingsService;
import vn.homestore.api.shop.infrastructure.ShopChangeLog;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@Transactional
public class OrderService {

    private final OrderRepository orderRepository;
    private final OrderItemRepository orderItemRepository;
    private final CartService cartService;
    private final InventoryService inventoryService;
    private final ShopSettingsService shopSettingsService;
    private final ShopChangeLog changeLog;
    private final ObjectMapper objectMapper = JsonMapper.builder().build();

    public OrderService(
            OrderRepository orderRepository,
            OrderItemRepository orderItemRepository,
            CartService cartService,
            InventoryService inventoryService,
            ShopSettingsService shopSettingsService,
            ShopChangeLog changeLog
    ) {
        this.orderRepository = orderRepository;
        this.orderItemRepository = orderItemRepository;
        this.cartService = cartService;
        this.inventoryService = inventoryService;
        this.shopSettingsService = shopSettingsService;
        this.changeLog = changeLog;
    }

    public OrderResponse checkout(String sessionToken, Long userId, CheckoutRequest request) {
        String customerPhone = PhoneNumbers.normalize(request.customerPhone());
        if (!PhoneNumbers.isValid(customerPhone)) {
            throw new InvalidRequestException("Số điện thoại không hợp lệ, vui lòng kiểm tra lại");
        }

        // A second submit of the same purchase waits here, then finds the order created by the first one.
        CheckoutRequest.BuyNow buyNow = request.buyNow();
        if (buyNow == null) {
            cartService.lockForCheckout(sessionToken, userId);
        } else {
            inventoryService.lockStock(buyNow.variantId());
        }
        if (request.checkoutKey() != null) {
            Optional<Order> existing = orderRepository.findByCheckoutKey(request.checkoutKey());
            if (existing.isPresent()) {
                Order order = existing.get();
                return mapToOrderResponse(order, orderItemRepository.findAllByOrderId(order.getId()));
            }
        }

        // After the lookup above: an order placed just before the shop closed must still come back.
        if (!shopSettingsService.isOrderingOpen()) {
            throw new ResourceConflictException("Shop đang không nhận đơn trên web. Liên hệ shop để mua nhé.");
        }

        CartResponse cart = buyNow == null
                ? cartService.getCart(sessionToken, userId)
                : cartService.previewItem(buyNow.variantId(), buyNow.quantity());

        if (cart.items() == null || cart.items().isEmpty()) {
            throw new InvalidRequestException("Giỏ hàng đang trống");
        }

        for (CartItemResponse item : cart.items()) {
            if (!item.inStock()) {
                throw outOfStock(item);
            }
        }
        if (request.expectedSubtotal() != null && request.expectedSubtotal().compareTo(cart.subtotal()) != 0) {
            throw new ResourceConflictException("Giá hoặc giỏ hàng vừa thay đổi, vui lòng kiểm tra lại trước khi đặt");
        }

        // Fixed lock order, so two carts holding the same products cannot deadlock each other.
        List<CartItemResponse> itemsInLockOrder = cart.items().stream()
                .sorted(Comparator.comparing(CartItemResponse::variantId))
                .toList();
        for (CartItemResponse item : itemsInLockOrder) {
            try {
                inventoryService.deductStock(item.variantId(), item.quantity());
            } catch (InvalidRequestException ex) {
                throw outOfStock(item);
            }
        }

        String orderNumber = generateOrderNumber();
        BigDecimal shippingFee = BigDecimal.ZERO;
        BigDecimal discountAmount = BigDecimal.ZERO;
        BigDecimal totalAmount = cart.subtotal().add(shippingFee).subtract(discountAmount);

        Order order = new Order(
                orderNumber,
                userId,
                request.customerName().trim(),
                trimToNull(request.customerEmail()),
                customerPhone,
                request.shippingAddressLine1().trim(),
                request.shippingWard().trim(),
                trimToNull(request.shippingDistrict()),
                request.shippingProvince().trim(),
                "VN",
                trimToNull(request.orderNotes()),
                request.paymentMethod(),
                PaymentStatus.PENDING,
                OrderStatus.PENDING,
                cart.currency(),
                cart.subtotal(),
                shippingFee,
                discountAmount,
                totalAmount,
                request.checkoutKey()
        );

        order = orderRepository.save(order);

        List<OrderItem> savedItems = new ArrayList<>();
        for (CartItemResponse item : cart.items()) {
            String attrJson = null;
            if (item.attributes() != null && !item.attributes().isEmpty()) {
                try {
                    attrJson = objectMapper.writeValueAsString(item.attributes());
                } catch (JacksonException ignored) {
                }
            }

            OrderItem orderItem = new OrderItem(
                    order.getId(),
                    item.variantId(),
                    item.productId(),
                    item.productName(),
                    item.productSlug(),
                    item.variantTitle(),
                    item.sku(),
                    item.thumbnailUrl(),
                    item.unitPrice(),
                    item.quantity(),
                    item.lineTotal(),
                    attrJson
            );
            savedItems.add(orderItemRepository.save(orderItem));
        }

        if (buyNow == null) {
            cartService.clearCart(sessionToken, userId);
        }

        return mapToOrderResponse(order, savedItems);
    }

    @Transactional(readOnly = true)
    public OrderResponse getOwnOrder(String orderNumber, Long userId) {
        Order order = orderRepository.findByOrderNumber(orderNumber)
                .filter(found -> userId.equals(found.getUserId()))
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng này"));

        List<OrderItem> items = orderItemRepository.findAllByOrderId(order.getId());
        return mapToOrderResponse(order, items);
    }

    /** For guests. A wrong phone gives the same answer as an unknown order number. */
    @Transactional(readOnly = true)
    public OrderResponse lookupOrder(String orderNumber, String phone) {
        String normalizedPhone = PhoneNumbers.normalize(phone);
        Order order = orderRepository.findByOrderNumber(orderNumber.trim().toUpperCase(Locale.ROOT))
                .filter(found -> PhoneNumbers.isValid(normalizedPhone)
                        && normalizedPhone.equals(PhoneNumbers.normalize(found.getCustomerPhone())))
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Không tìm thấy đơn hàng khớp với mã đơn và số điện thoại này"));

        return mapToOrderResponse(order, orderItemRepository.findAllByOrderId(order.getId()));
    }

    @Transactional(readOnly = true)
    public Page<OrderResponse> listMyOrders(Long userId, Pageable pageable) {
        Page<Order> orderPage = orderRepository.findAllByUserIdOrderByCreatedAtDesc(userId, pageable);
        return mapPageToResponse(orderPage);
    }

    @Transactional(readOnly = true)
    public Page<OrderResponse> adminListOrders(OrderStatus status, Pageable pageable) {
        Page<Order> orderPage = status != null
                ? orderRepository.findAllByOrderStatusOrderByCreatedAtDesc(status, pageable)
                : orderRepository.findAllByOrderByCreatedAtDesc(pageable);

        return mapPageToResponse(orderPage);
    }

    @Transactional(readOnly = true)
    public OrderResponse adminGetOrder(Long id) {
        Order order = orderRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng này"));

        List<OrderItem> items = orderItemRepository.findAllByOrderId(order.getId());
        return mapToOrderResponse(order, items);
    }

    /** Pressing the button twice is harmless: the second call finds the order confirmed with the same fee. */
    public OrderResponse adminConfirmOrder(Long id, UpdateShippingFeeRequest request) {
        Order order = orderRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng này"));
        boolean sameFee = order.isShippingFeeConfirmed() && order.getShippingFee().compareTo(request.shippingFee()) == 0;
        if (order.getOrderStatus() != OrderStatus.PENDING) {
            if (order.getOrderStatus() == OrderStatus.CONFIRMED && sameFee) {
                return mapToOrderResponse(order, orderItemRepository.findAllByOrderId(id));
            }
            throw changedMeanwhile(order);
        }
        if (!sameFee) {
            if (order.getPaymentStatus() != PaymentStatus.PENDING) {
                throw new ResourceConflictException("Khách đã trả tiền nên không đổi được phí ship");
            }
            order.confirmShippingFee(request.shippingFee());
        }

        order.updateStatus(OrderStatus.CONFIRMED, null);
        return mapToOrderResponse(orderRepository.save(order), orderItemRepository.findAllByOrderId(id));
    }

    public OrderResponse adminUpdateShippingFee(Long id, UpdateShippingFeeRequest request) {
        Order order = orderRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng này"));
        if (!order.getOrderStatus().isBeforeShipping() || order.getPaymentStatus() != PaymentStatus.PENDING) {
            throw new ResourceConflictException("Chỉ sửa được phí ship khi đơn chưa giao và chưa thanh toán");
        }

        order.confirmShippingFee(request.shippingFee());
        return mapToOrderResponse(orderRepository.save(order), orderItemRepository.findAllByOrderId(id));
    }

    public OrderResponse adminUpdateOrderStatus(Long id, UpdateOrderStatusRequest request) {
        Order order = orderRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng này"));
        if (!order.getOrderStatus().canTransitionTo(request.orderStatus())) {
            throw changedMeanwhile(order);
        }

        // If transitioning to CANCELLED from a non-cancelled state, return stock to inventory
        if (request.orderStatus() == OrderStatus.CANCELLED && order.getOrderStatus() != OrderStatus.CANCELLED) {
            List<OrderItem> items = orderItemRepository.findAllByOrderId(order.getId()).stream()
                    .sorted(Comparator.comparing(OrderItem::getVariantId))
                    .toList();
            for (OrderItem item : items) {
                inventoryService.adjustStock(item.getVariantId(), new AdjustStockRequest(item.getQuantity()));
            }
            changeLog.orderCancelled(order.getId(), order.getOrderNumber(), order.getCustomerName());
        }

        order.updateStatus(request.orderStatus(), request.paymentStatus());
        order = orderRepository.save(order);

        List<OrderItem> items = orderItemRepository.findAllByOrderId(order.getId());
        return mapToOrderResponse(order, items);
    }

    private Page<OrderResponse> mapPageToResponse(Page<Order> orderPage) {
        List<Order> orders = orderPage.getContent();
        if (orders.isEmpty()) {
            return new PageImpl<>(List.of(), orderPage.getPageable(), orderPage.getTotalElements());
        }

        List<Long> orderIds = orders.stream().map(Order::getId).toList();
        Map<Long, List<OrderItem>> itemsByOrderId = orderItemRepository.findAllByOrderIdIn(orderIds).stream()
                .collect(Collectors.groupingBy(OrderItem::getOrderId));

        List<OrderResponse> responses = orders.stream()
                .map(order -> mapToOrderResponse(order, itemsByOrderId.getOrDefault(order.getId(), List.of())))
                .toList();

        return new PageImpl<>(responses, orderPage.getPageable(), orderPage.getTotalElements());
    }

    private OrderResponse mapToOrderResponse(Order order, List<OrderItem> items) {
        List<OrderItemResponse> itemResponses = items.stream()
                .map(item -> new OrderItemResponse(
                        item.getId(),
                        item.getVariantId(),
                        item.getProductId(),
                        item.getProductName(),
                        item.getProductSlug(),
                        item.getVariantTitle(),
                        item.getSku(),
                        item.getThumbnailUrl(),
                        item.getUnitPrice(),
                        item.getQuantity(),
                        item.getLineTotal(),
                        item.getAttributesJson()
                ))
                .toList();

        return new OrderResponse(
                order.getId(),
                order.getOrderNumber(),
                order.getUserId(),
                order.getCustomerName(),
                order.getCustomerEmail(),
                order.getCustomerPhone(),
                order.getShippingAddressLine1(),
                order.getShippingWard(),
                order.getShippingDistrict(),
                order.getShippingProvince(),
                order.getShippingCountry(),
                order.getOrderNotes(),
                order.getPaymentMethod(),
                order.getPaymentStatus(),
                order.getOrderStatus(),
                order.getCurrency(),
                order.getSubtotal(),
                order.getShippingFee(),
                order.isShippingFeeConfirmed(),
                order.getDiscountAmount(),
                order.getTotalAmount(),
                itemResponses,
                order.isWaitingForTransfer() ? shopSettingsService.transferTarget().orElse(null) : null,
                order.getCreatedAt(),
                order.getUpdatedAt()
        );
    }

    /** The screens only offer allowed steps, so this means another phone changed the order first. */
    private static ResourceConflictException changedMeanwhile(Order order) {
        String now = switch (order.getOrderStatus()) {
            case PENDING -> "chờ gọi khách";
            case CONFIRMED, PROCESSING -> "chờ gửi hàng";
            case SHIPPED -> "đang giao";
            case DELIVERED -> "đã giao xong";
            case CANCELLED -> "đã hủy";
        };
        return new ResourceConflictException("Đơn này đã chuyển sang “" + now + "”. Tải lại trang để xem.");
    }

    private static ResourceConflictException outOfStock(CartItemResponse item) {
        return new ResourceConflictException(
                "\"" + item.productName() + "\" không còn đủ hàng, vui lòng giảm số lượng hoặc chọn món khác");
    }

    private static String trimToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private String generateOrderNumber() {
        String datePart = LocalDate.now().format(DateTimeFormatter.ofPattern("yyyyMMdd"));
        String randomSuffix = UUID.randomUUID().toString().substring(0, 6).toUpperCase();
        return "HS-" + datePart + "-" + randomSuffix;
    }
}
