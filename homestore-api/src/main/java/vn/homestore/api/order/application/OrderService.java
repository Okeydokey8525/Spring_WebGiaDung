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
import vn.homestore.api.identity.security.SignedInUser;
import vn.homestore.api.inventory.api.AdjustStockRequest;
import vn.homestore.api.inventory.application.InventoryService;
import vn.homestore.api.order.api.CheckoutRequest;
import vn.homestore.api.order.api.DeliveryPoint;
import vn.homestore.api.order.api.ManualOrderItem;
import vn.homestore.api.order.api.ManualOrderRequest;
import vn.homestore.api.order.api.OrderItemResponse;
import vn.homestore.api.order.api.OrderResponse;
import vn.homestore.api.order.api.UpdateOrderStatusRequest;
import vn.homestore.api.order.api.UpdateShippingFeeRequest;
import vn.homestore.api.order.domain.Order;
import vn.homestore.api.order.domain.OrderItem;
import vn.homestore.api.order.domain.OrderSource;
import vn.homestore.api.order.domain.OrderStatus;
import vn.homestore.api.order.domain.PaymentMethod;
import vn.homestore.api.order.domain.PaymentStatus;
import vn.homestore.api.order.infrastructure.OrderItemRepository;
import vn.homestore.api.order.infrastructure.ManualOrderRepository;
import vn.homestore.api.order.infrastructure.OrderAlertRepository;
import vn.homestore.api.order.infrastructure.OrderRepository;
import vn.homestore.api.shop.application.ShopSettingsService;
import vn.homestore.api.shop.infrastructure.ShopChangeLog;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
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
    private final ManualOrderRepository manualOrders;
    private final OrderAlertRepository alerts;
    private final ObjectMapper objectMapper = JsonMapper.builder().build();

    public OrderService(
            OrderRepository orderRepository,
            OrderItemRepository orderItemRepository,
            CartService cartService,
            InventoryService inventoryService,
            ShopSettingsService shopSettingsService,
            ShopChangeLog changeLog,
            ManualOrderRepository manualOrders,
            OrderAlertRepository alerts
    ) {
        this.orderRepository = orderRepository;
        this.orderItemRepository = orderItemRepository;
        this.cartService = cartService;
        this.inventoryService = inventoryService;
        this.shopSettingsService = shopSettingsService;
        this.changeLog = changeLog;
        this.manualOrders = manualOrders;
        this.alerts = alerts;
    }

    public OrderResponse checkout(String sessionToken, Long userId, String checkoutSession, CheckoutRequest request) {
        String customerPhone = PhoneNumbers.normalize(request.customerPhone());
        if (!PhoneNumbers.isValid(customerPhone)) {
            throw new InvalidRequestException("Số điện thoại không hợp lệ, vui lòng kiểm tra lại");
        }
        if (request.paymentMethod() != PaymentMethod.COD && request.paymentMethod() != PaymentMethod.BANK_TRANSFER) {
            throw new InvalidRequestException("Chọn trả tiền khi nhận hàng hoặc chuyển khoản.");
        }

        // A second submit of the same purchase waits here, then finds the order created by the first one.
        CheckoutRequest.BuyNow buyNow = request.buyNow();
        List<Long> selectedIds = request.cartItemIds();
        if (buyNow != null && selectedIds != null) {
            throw new InvalidRequestException("Chọn mua ngay hoặc mua các món đã chọn trong giỏ.");
        }
        if (buyNow == null) {
            cartService.lockForCheckout(sessionToken, userId);
        } else {
            inventoryService.lockStock(buyNow.variantId());
        }
        if (request.checkoutKey() != null) {
            Optional<Order> existing = orderRepository.findByCheckoutKey(request.checkoutKey());
            if (existing.isPresent()) {
                Order order = existing.get();
                if (!order.belongsToCheckout(userId, checkoutSession)) {
                    throw new ResourceConflictException("Phiên đặt hàng đã thay đổi. Tra cứu đơn hoặc quay lại giỏ hàng.");
                }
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

        List<CartItemResponse> items = selectedIds == null ? cart.items() : selectedItems(cart, selectedIds);
        if (items == null || items.isEmpty()) {
            throw new InvalidRequestException("Giỏ hàng đang trống");
        }

        for (CartItemResponse item : items) {
            if (!item.inStock()) {
                throw outOfStock(item);
            }
        }
        BigDecimal subtotal = items.stream().map(CartItemResponse::lineTotal).reduce(BigDecimal.ZERO, BigDecimal::add);
        if (request.expectedSubtotal() != null && request.expectedSubtotal().compareTo(subtotal) != 0) {
            throw new ResourceConflictException("Giá hoặc giỏ hàng vừa thay đổi, vui lòng kiểm tra lại trước khi đặt");
        }

        // Fixed lock order, so two carts holding the same products cannot deadlock each other.
        List<CartItemResponse> itemsInLockOrder = items.stream()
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
        BigDecimal totalAmount = subtotal.add(shippingFee).subtract(discountAmount);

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
                subtotal,
                shippingFee,
                discountAmount,
                totalAmount,
                request.checkoutKey()
        );

        if (request.deliveryPoint() != null) {
            order.recordDeliveryPoint(request.deliveryPoint().latitude(), request.deliveryPoint().longitude());
        }
        order.bindCheckoutSession(checkoutSession);
        order = orderRepository.save(order);
        List<OrderItem> savedItems = saveItems(order.getId(), items);

        if (selectedIds != null) {
            cartService.removePurchasedItems(cart.id(), selectedIds);
        } else if (buyNow == null) {
            cartService.clearCart(sessionToken, userId);
        }

        alerts.enqueue(order.getId(), orderNumber);
        alerts.enqueueCustomerReceipt(order.getId(), orderNumber, order.getCustomerEmail());
        return mapToOrderResponse(order, savedItems);
    }

    @Transactional(readOnly = true)
    public List<ManualOrderItem> searchManualItems(String query) {
        var choices = manualOrders.search(query);
        Map<Long, Integer> quantities = new LinkedHashMap<>();
        Map<Long, Integer> availability = new LinkedHashMap<>();
        for (var item : choices) {
            quantities.put(item.variantId(), 1);
            availability.put(item.variantId(), item.available());
        }
        return cartService.quoteVndItems(quantities).stream()
                .map(item -> new ManualOrderItem(item.variantId(), item.sku(), item.productName(),
                        item.variantTitle(), item.unitPrice(), availability.get(item.variantId()), item.thumbnailUrl()))
                .toList();
    }

    public OrderResponse createManualOrder(ManualOrderRequest request) {
        String phone = PhoneNumbers.normalize(request.customerPhone());
        if (!PhoneNumbers.isValid(phone)) throw new InvalidRequestException("Số điện thoại người nhận không hợp lệ.");
        if (request.source() == OrderSource.WEB) throw new InvalidRequestException("Chọn nguồn Điện thoại hoặc Zalo.");
        if (request.paymentMethod() != PaymentMethod.COD && request.paymentMethod() != PaymentMethod.BANK_TRANSFER) {
            throw new InvalidRequestException("Chọn COD hoặc Chuyển khoản.");
        }

        Optional<Long> prior = manualOrders.lockRequest(request.requestId());
        if (prior.isPresent()) return adminGetOrder(prior.get());

        Map<Long, Integer> quantities = new LinkedHashMap<>();
        Map<Long, BigDecimal> expectedPrices = new LinkedHashMap<>();
        for (ManualOrderRequest.Line line : request.items()) {
            if (quantities.putIfAbsent(line.variantId(), line.quantity()) != null) {
                throw new InvalidRequestException("Mỗi SKU chỉ xuất hiện một lần trong đơn.");
            }
            expectedPrices.put(line.variantId(), line.expectedPrice());
        }
        List<CartItemResponse> items = cartService.quoteVndItems(quantities);
        if (items.size() != quantities.size()) {
            throw new ResourceConflictException("Có SKU không còn bán bằng VND. Hãy kiểm tra lại các món.");
        }

        for (CartItemResponse item : items) {
            if (expectedPrices.get(item.variantId()).compareTo(item.unitPrice()) != 0) {
                throw new ResourceConflictException("Giá SKU " + item.sku() + " vừa đổi. Tìm lại SKU và cập nhật dòng.");
            }
            if (!item.inStock()) {
                throw new ResourceConflictException("SKU " + item.sku() + " đã hết hàng hoặc ngừng bán.");
            }
        }
        BigDecimal subtotal = items.stream().map(CartItemResponse::lineTotal).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal total = subtotal.add(request.shippingFee());
        if (total.compareTo(BigDecimal.TEN.pow(17)) >= 0) {
            throw new InvalidRequestException("Tổng tiền vượt mức hệ thống hỗ trợ.");
        }

        // Same lock order as web checkout. Only sell physical stock that isn't already reserved.
        List<CartItemResponse> inLockOrder = items.stream().sorted(Comparator.comparing(CartItemResponse::variantId)).toList();
        for (CartItemResponse item : inLockOrder) {
            inventoryService.lockStock(item.variantId());
            var stock = inventoryService.getInventoryByVariantId(item.variantId());
            if (stock.availableQuantity() < item.quantity()) {
                throw new ResourceConflictException("SKU " + item.sku() + " còn bán được "
                        + Math.max(0, stock.availableQuantity()) + " món. Hãy giảm số lượng.");
            }
        }
        for (CartItemResponse item : inLockOrder) {
            inventoryService.adjustStock(item.variantId(), new AdjustStockRequest(-item.quantity()));
        }

        Order order = new Order(generateOrderNumber(), null, request.customerName().strip(), null, phone,
                request.shippingAddressLine1().strip(), request.shippingWard().strip(), null,
                request.shippingProvince().strip(), "VN", trimToNull(request.orderNotes()),
                request.paymentMethod(), PaymentStatus.PENDING, OrderStatus.CONFIRMED, "VND", subtotal,
                request.shippingFee(), BigDecimal.ZERO, total, null);
        order.identifyManualSource(request.source());
        order.confirmShippingFee(request.shippingFee());
        orderRepository.save(order);
        List<OrderItem> saved = saveItems(order.getId(), items);
        manualOrders.record(request.requestId(), order.getId(), SignedInUser.current().map(SignedInUser::accountId).orElse(null));
        return mapToOrderResponse(order, saved);
    }

    private List<OrderItem> saveItems(long orderId, List<CartItemResponse> items) {
        List<OrderItem> saved = new ArrayList<>();
        for (CartItemResponse item : items) {
            String attrJson = null;
            if (item.attributes() != null && !item.attributes().isEmpty()) {
                try {
                    attrJson = objectMapper.writeValueAsString(item.attributes());
                } catch (JacksonException ignored) {
                }
            }
            saved.add(orderItemRepository.save(new OrderItem(orderId, item.variantId(), item.productId(),
                    item.productName(), item.productSlug(), item.variantTitle(), item.sku(), item.thumbnailUrl(),
                    item.unitPrice(), item.quantity(), item.lineTotal(), attrJson)));
        }
        return saved;
    }

    private List<CartItemResponse> selectedItems(CartResponse cart, List<Long> selectedIds) {
        Set<Long> ids = Set.copyOf(selectedIds);
        List<CartItemResponse> items = cart.items().stream().filter(item -> ids.contains(item.id())).toList();
        if (items.size() != selectedIds.size()) {
            throw new ResourceConflictException("Giỏ hàng vừa thay đổi. Vui lòng quay lại giỏ để chọn lại món.");
        }
        return items;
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

        return mapToOrderResponse(order, orderItemRepository.findAllByOrderId(order.getId()), false);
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
        if (order.getPaymentMethod() == PaymentMethod.COD && request.paymentStatus() == PaymentStatus.PAID
                && order.getPaymentStatus() != PaymentStatus.PAID) {
            throw new ResourceConflictException("Ghi tiền COD thực nhận trong mục Đối soát tiền đơn.");
        }

        if (order.getOrderStatus() == OrderStatus.SHIPPED && request.orderStatus() == OrderStatus.CANCELLED) {
            throw new ResourceConflictException("Báo giao thất bại và kiểm hàng hoàn để nhập lại kho.");
        }

        // Orders cancelled before handoff have not left the shop.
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
        return mapToOrderResponse(order, items, true);
    }

    private OrderResponse mapToOrderResponse(Order order, List<OrderItem> items, boolean includeRecipient) {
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
                includeRecipient ? order.getId() : null,
                order.getOrderNumber(),
                includeRecipient ? order.getUserId() : null,
                includeRecipient ? order.getCustomerName() : null,
                includeRecipient ? order.getCustomerEmail() : null,
                includeRecipient ? order.getCustomerPhone() : null,
                includeRecipient ? order.getShippingAddressLine1() : null,
                includeRecipient ? order.getShippingWard() : null,
                includeRecipient ? order.getShippingDistrict() : null,
                includeRecipient ? order.getShippingProvince() : null,
                includeRecipient ? order.getShippingCountry() : null,
                !includeRecipient || order.getDeliveryLatitude() == null ? null
                        : new DeliveryPoint(order.getDeliveryLatitude(), order.getDeliveryLongitude()),
                includeRecipient ? order.getOrderNotes() : null,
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
                order.getUpdatedAt(),
                includeRecipient ? order.getSource() : null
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
