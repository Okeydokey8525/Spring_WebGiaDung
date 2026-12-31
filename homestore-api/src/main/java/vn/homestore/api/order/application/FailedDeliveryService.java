package vn.homestore.api.order.application;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.homestore.api.common.error.InvalidRequestException;
import vn.homestore.api.common.error.ResourceConflictException;
import vn.homestore.api.common.error.ResourceNotFoundException;
import vn.homestore.api.identity.security.SignedInUser;
import vn.homestore.api.inventory.api.AdjustStockRequest;
import vn.homestore.api.inventory.application.InventoryService;
import vn.homestore.api.order.api.FailedDeliveryResponse;
import vn.homestore.api.order.api.FailedDeliveryResponse.Line;
import vn.homestore.api.order.domain.Order;
import vn.homestore.api.order.domain.OrderItem;
import vn.homestore.api.order.domain.OrderStatus;
import vn.homestore.api.order.infrastructure.FailedDeliveryRepository;
import vn.homestore.api.order.infrastructure.OrderItemRepository;
import vn.homestore.api.order.infrastructure.OrderRepository;
import vn.homestore.api.shop.infrastructure.ShopChangeLog;

import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.TreeMap;

@Service
@Transactional(readOnly = true)
public class FailedDeliveryService {
    private final OrderRepository orders;
    private final OrderItemRepository orderItems;
    private final FailedDeliveryRepository failures;
    private final InventoryService inventory;
    private final ShopChangeLog changeLog;

    public FailedDeliveryService(OrderRepository orders, OrderItemRepository orderItems,
                                 FailedDeliveryRepository failures, InventoryService inventory, ShopChangeLog changeLog) {
        this.orders = orders;
        this.orderItems = orderItems;
        this.failures = failures;
        this.inventory = inventory;
        this.changeLog = changeLog;
    }

    public Optional<FailedDeliveryResponse> get(long orderId) {
        if (!orders.existsById(orderId)) throw missingOrder();
        return failures.find(orderId);
    }

    @Transactional
    public FailedDeliveryResponse report(long orderId) {
        Order order = lockOrder(orderId);
        if (order.getOrderStatus() == OrderStatus.CANCELLED) return recorded(orderId);
        if (order.getOrderStatus() != OrderStatus.SHIPPED) {
            throw new ResourceConflictException("Chỉ báo giao thất bại cho đơn đang giao.");
        }
        failures.report(orderId, actor());
        order.updateStatus(OrderStatus.CANCELLED, null);
        changeLog.orderCancelled(orderId, order.getOrderNumber(), order.getCustomerName());
        return recorded(orderId);
    }

    @Transactional
    public FailedDeliveryResponse receive(long orderId) {
        lockOrder(orderId);
        FailedDeliveryResponse current = recorded(orderId);
        if (current.receivedAt() != null) return current;
        failures.receive(orderId, actor());
        return recorded(orderId);
    }

    @Transactional
    public FailedDeliveryResponse inspect(long orderId, String note, List<Line> items) {
        lockOrder(orderId);
        FailedDeliveryResponse current = recorded(orderId);
        if (current.receivedAt() == null) {
            throw new ResourceConflictException("Xác nhận hàng đã về trước khi chốt kết quả kiểm.");
        }

        List<Line> sorted = items.stream().sorted(Comparator.comparingLong(Line::orderItemId)).toList();
        String savedNote = note == null || note.isBlank() ? null : note.strip();
        if (current.inspectedAt() != null) {
            if (sorted.equals(current.items()) && Objects.equals(savedNote, current.note())) return current;
            throw new ResourceConflictException("Đơn đã chốt kiểm hàng và ghi tồn kho.");
        }

        Map<Long, Line> byItem = new HashMap<>();
        for (Line line : sorted) {
            if (byItem.putIfAbsent(line.orderItemId(), line) != null) {
                throw new InvalidRequestException("Mỗi dòng hàng chỉ được ghi một lần.");
            }
        }
        List<OrderItem> purchased = orderItems.findAllByOrderId(orderId);
        if (byItem.size() != purchased.size() || purchased.stream().anyMatch(item -> !byItem.containsKey(item.getId()))) {
            throw new InvalidRequestException("Kiểm đầy đủ các dòng hàng thuộc đơn này.");
        }

        Map<Long, Integer> stockChanges = new TreeMap<>();
        for (OrderItem item : purchased) {
            Line line = byItem.get(item.getId());
            long returned = (long) line.sellableQuantity() + line.damagedQuantity();
            if (returned > item.getQuantity()) {
                throw new InvalidRequestException("Số lượng hàng về vượt số đã gửi của SKU " + item.getSku() + ".");
            }
            if (line.sellableQuantity() > 0) {
                stockChanges.merge(item.getVariantId(), line.sellableQuantity(), Math::addExact);
            }
        }

        stockChanges.forEach((variantId, quantity) -> inventory.adjustByHand(variantId, new AdjustStockRequest(quantity)));
        failures.inspect(orderId, actor(), savedNote, sorted);
        return recorded(orderId);
    }

    private Order lockOrder(long orderId) {
        return orders.findByIdForUpdate(orderId).orElseThrow(FailedDeliveryService::missingOrder);
    }

    private FailedDeliveryResponse recorded(long orderId) {
        return failures.find(orderId).orElseThrow(() ->
                new ResourceConflictException("Đơn này chưa được báo giao thất bại."));
    }

    private static String actor() {
        return SignedInUser.current().map(SignedInUser::fullName).orElse("Quản trị");
    }

    private static ResourceNotFoundException missingOrder() {
        return new ResourceNotFoundException("Không tìm thấy đơn hàng.");
    }
}
