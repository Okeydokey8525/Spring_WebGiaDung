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
import vn.homestore.api.common.error.ResourceNotFoundException;
import vn.homestore.api.inventory.api.AdjustStockRequest;
import vn.homestore.api.inventory.application.InventoryService;
import vn.homestore.api.order.api.CheckoutRequest;
import vn.homestore.api.order.api.OrderItemResponse;
import vn.homestore.api.order.api.OrderResponse;
import vn.homestore.api.order.api.UpdateOrderStatusRequest;
import vn.homestore.api.order.domain.Order;
import vn.homestore.api.order.domain.OrderItem;
import vn.homestore.api.order.domain.OrderStatus;
import vn.homestore.api.order.domain.PaymentStatus;
import vn.homestore.api.order.infrastructure.OrderItemRepository;
import vn.homestore.api.order.infrastructure.OrderRepository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@Transactional
public class OrderService {

    private final OrderRepository orderRepository;
    private final OrderItemRepository orderItemRepository;
    private final CartService cartService;
    private final InventoryService inventoryService;
    private final ObjectMapper objectMapper = JsonMapper.builder().build();

    public OrderService(
            OrderRepository orderRepository,
            OrderItemRepository orderItemRepository,
            CartService cartService,
            InventoryService inventoryService
    ) {
        this.orderRepository = orderRepository;
        this.orderItemRepository = orderItemRepository;
        this.cartService = cartService;
        this.inventoryService = inventoryService;
    }

    public OrderResponse checkout(String sessionToken, Long userId, CheckoutRequest request) {
        CartResponse cart = cartService.getCart(sessionToken, userId);

        if (cart.items() == null || cart.items().isEmpty()) {
            throw new InvalidRequestException("Cannot place an order with an empty cart");
        }

        // Deduct inventory for all items in the cart
        for (CartItemResponse item : cart.items()) {
            inventoryService.deductStock(item.variantId(), item.quantity());
        }

        String orderNumber = generateOrderNumber();
        BigDecimal shippingFee = BigDecimal.ZERO;
        BigDecimal discountAmount = BigDecimal.ZERO;
        BigDecimal totalAmount = cart.subtotal().add(shippingFee).subtract(discountAmount);

        Order order = new Order(
                orderNumber,
                userId,
                request.customerName().trim(),
                request.customerEmail().trim(),
                request.customerPhone().trim(),
                request.shippingAddressLine1().trim(),
                request.shippingWard() != null ? request.shippingWard().trim() : null,
                request.shippingDistrict().trim(),
                request.shippingProvince().trim(),
                "VN",
                request.orderNotes() != null ? request.orderNotes().trim() : null,
                request.paymentMethod(),
                PaymentStatus.PENDING,
                OrderStatus.PENDING,
                cart.currency(),
                cart.subtotal(),
                shippingFee,
                discountAmount,
                totalAmount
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

        // Clear the cart
        cartService.clearCart(sessionToken, userId);

        return mapToOrderResponse(order, savedItems);
    }

    @Transactional(readOnly = true)
    public OrderResponse getOrderByOrderNumber(String orderNumber) {
        Order order = orderRepository.findByOrderNumber(orderNumber)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found"));

        List<OrderItem> items = orderItemRepository.findAllByOrderId(order.getId());
        return mapToOrderResponse(order, items);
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
                .orElseThrow(() -> new ResourceNotFoundException("Order not found"));

        List<OrderItem> items = orderItemRepository.findAllByOrderId(order.getId());
        return mapToOrderResponse(order, items);
    }

    public OrderResponse adminUpdateOrderStatus(Long id, UpdateOrderStatusRequest request) {
        Order order = orderRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found"));

        // If transitioning to CANCELLED from a non-cancelled state, return stock to inventory
        if (request.orderStatus() == OrderStatus.CANCELLED && order.getOrderStatus() != OrderStatus.CANCELLED) {
            List<OrderItem> items = orderItemRepository.findAllByOrderId(order.getId());
            for (OrderItem item : items) {
                inventoryService.adjustStock(item.getVariantId(), new AdjustStockRequest(item.getQuantity()));
            }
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
                order.getDiscountAmount(),
                order.getTotalAmount(),
                itemResponses,
                order.getCreatedAt(),
                order.getUpdatedAt()
        );
    }

    private String generateOrderNumber() {
        String datePart = LocalDate.now().format(DateTimeFormatter.ofPattern("yyyyMMdd"));
        String randomSuffix = UUID.randomUUID().toString().substring(0, 6).toUpperCase();
        return "HS-" + datePart + "-" + randomSuffix;
    }
}
