package vn.homestore.api.order.application;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.homestore.api.common.error.InvalidRequestException;
import vn.homestore.api.common.error.ResourceConflictException;
import vn.homestore.api.common.error.ResourceNotFoundException;
import vn.homestore.api.order.api.PackingResponse;
import vn.homestore.api.order.api.SaveShipmentsRequest;
import vn.homestore.api.order.api.ShipmentDetails;
import vn.homestore.api.order.domain.Order;
import vn.homestore.api.order.domain.OrderItem;
import vn.homestore.api.order.domain.OrderStatus;
import vn.homestore.api.order.domain.PaymentMethod;
import vn.homestore.api.order.domain.PaymentStatus;
import vn.homestore.api.order.domain.ShippingCarrier;
import vn.homestore.api.order.infrastructure.OrderItemRepository;
import vn.homestore.api.order.infrastructure.OrderRepository;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;
import java.util.UUID;
import java.util.stream.Collectors;
import java.util.stream.Stream;

@Service
@Transactional(readOnly = true)
public class OrderShipmentService {
    private final OrderRepository orders;
    private final OrderItemRepository items;

    private final JdbcTemplate jdbc;

    public OrderShipmentService(OrderRepository orders, OrderItemRepository items, JdbcTemplate jdbc) {
        this.orders = orders;
        this.items = items;
        this.jdbc = jdbc;
    }

    public ShipmentDetails get(long id) {
        return ShipmentDetails.from(orders.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng này.")));
    }

    @Transactional
    public void save(SaveShipmentsRequest request) {
        List<SaveShipmentsRequest.Line> lines = request.orders().stream()
                .sorted(Comparator.comparing(SaveShipmentsRequest.Line::orderId)).toList();
        List<Long> ids = lines.stream().map(SaveShipmentsRequest.Line::orderId).toList();
        validateIds(ids);
        String batch = request.batch() == null ? null : request.batch().toString();
        List<Assignment> prepared = new ArrayList<>();
        for (SaveShipmentsRequest.Line line : lines) {
            Order order = orders.findByIdForUpdate(line.orderId())
                    .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy một đơn trong danh sách."));
            prepared.add(checkLine(order, line, batch, request.allowUnpaidTransfer()));
        }
        if (batch != null) claimBatch(batch, ids);
        for (Assignment assignment : prepared) {
            if (assignment.replayed()) continue;
            if (assignment.changed()) {
                assignment.order().recordShipment(assignment.carrier(), assignment.carrierName(), assignment.code());
            }
            if (batch != null) assignment.order().handOver(batch);
        }
    }

    private void claimBatch(String batch, List<Long> ids) {
        var existing = jdbc.queryForList("""
                SELECT id FROM dbo.order_shipment_batches WITH (UPDLOCK, HOLDLOCK) WHERE id = ?
                """, String.class, batch);
        if (existing.isEmpty()) {
            jdbc.update("INSERT INTO dbo.order_shipment_batches(id) VALUES (?)", batch);
        } else {
            List<Long> previous = orders.findTop31ByShipmentBatchOrderByIdAsc(batch).stream().map(Order::getId).toList();
            if (!previous.equals(ids)) throw new ResourceConflictException("Đợt này đã bàn giao một danh sách đơn khác.");
        }
    }

    private static Assignment checkLine(Order order, SaveShipmentsRequest.Line line, String batch, boolean allowUnpaid) {
        String carrierName = line.carrier() == ShippingCarrier.OTHER ? clean(line.carrierName()) : null;
        String code = clean(line.trackingCode());
        if (line.carrier() == ShippingCarrier.OTHER && carrierName == null) {
            throw new InvalidRequestException(order.getOrderNumber() + " cần tên hãng giao.");
        }
        boolean same = line.carrier() == order.getShippingCarrier()
                && Objects.equals(carrierName, order.getShippingCarrierName())
                && Objects.equals(code, order.getTrackingCode());

        boolean replayed = batch != null && batch.equals(order.getShipmentBatch()) && same;
        Assignment assignment = new Assignment(order, line.carrier(), carrierName, code, !same, replayed);
        if (replayed) return assignment;
        OrderStatus status = order.getOrderStatus();
        boolean ready = status == OrderStatus.CONFIRMED || status == OrderStatus.PROCESSING;
        if ((!ready && status != OrderStatus.SHIPPED) || (batch != null && !ready)) {
            throw conflict(order, "đã đổi trạng thái. Tải lại danh sách.");
        }
        if (line.revision() != order.getShipmentRevision() && !same) {
            throw conflict(order, "đã được đổi thông tin giao hàng. Tải lại trước khi sửa.");
        }
        if ((batch != null || status == OrderStatus.SHIPPED) && line.carrier() != ShippingCarrier.SELF && code == null) {
            throw conflict(order, "chưa có mã vận đơn.");
        }
        if (batch != null) {
            if (!order.isShippingFeeConfirmed()) {
                throw conflict(order, "chưa chốt phí giao.");
            }
            if (order.getPaymentMethod() == PaymentMethod.BANK_TRANSFER
                    && order.getPaymentStatus() != PaymentStatus.PAID && !allowUnpaid) {
                throw conflict(order, "chưa ghi nhận chuyển khoản. Xác nhận riêng nếu vẫn bàn giao.");
            }
        }

        return assignment;
    }

    private record Assignment(Order order, ShippingCarrier carrier, String carrierName, String code,
                              boolean changed, boolean replayed) {}

    public PackingResponse packing(List<Long> ids, UUID batch) {
        if ((ids == null) == (batch == null)) {
            throw new InvalidRequestException("Chọn đơn để in hoặc mở một đợt bàn giao.");
        }
        List<Order> selected;
        if (batch != null) {
            selected = orders.findTop31ByShipmentBatchOrderByIdAsc(batch.toString());
            if (selected.isEmpty()) throw new ResourceNotFoundException("Không tìm thấy đợt bàn giao.");
            if (selected.size() > 30) throw new InvalidRequestException("Một lượt in tối đa 30 đơn.");
        } else {
            validateIds(ids);
            var byId = orders.findAllById(ids).stream().collect(Collectors.toMap(Order::getId, order -> order));
            if (byId.size() != ids.size()) throw new ResourceNotFoundException("Không tìm thấy một đơn để in.");
            selected = ids.stream().map(byId::get).toList();
            for (Order order : selected) {
                if (!canPrint(order)) throw conflict(order, "chưa nhận hoặc đã hủy. Chọn lại trước khi in.");
            }
        }

        List<Order> printable = selected.stream().filter(OrderShipmentService::canPrint).toList();
        if (printable.isEmpty()) return new PackingResponse(List.of(), selected.size());
        var byOrder = items.findAllByOrderIdIn(printable.stream().map(Order::getId).toList()).stream()
                .sorted(Comparator.comparing(OrderItem::getId))
                .collect(Collectors.groupingBy(OrderItem::getOrderId));
        return new PackingResponse(printable.stream().map(order ->
                slip(order, byOrder.getOrDefault(order.getId(), List.of()))).toList(), selected.size() - printable.size());
    }

    private static boolean canPrint(Order order) {
        return order.getOrderStatus() != OrderStatus.PENDING && order.getOrderStatus() != OrderStatus.CANCELLED;
    }

    private static PackingResponse.Slip slip(Order order, List<OrderItem> items) {
        BigDecimal collection = order.getPaymentMethod() == PaymentMethod.COD
                && order.getPaymentStatus() == PaymentStatus.PENDING && order.isShippingFeeConfirmed()
                && order.getOrderStatus() != OrderStatus.DELIVERED
                ? order.getTotalAmount() : null;
        String address = Stream.of(order.getShippingAddressLine1(), order.getShippingWard(),
                        order.getShippingDistrict(), order.getShippingProvince())
                .filter(part -> part != null && !part.isBlank()).collect(Collectors.joining(", "));
        return new PackingResponse.Slip(order.getId(), order.getOrderNumber(), order.getCustomerName(),
                order.getCustomerPhone(), address, order.getOrderNotes(), order.getPaymentMethod(),
                order.getPaymentStatus(), collection, ShipmentDetails.from(order),
                items.stream().map(item -> new PackingResponse.Item(item.getProductName(), item.getVariantTitle(),
                        item.getSku(), item.getQuantity())).toList(), order.getOrderStatus());
    }

    private static void validateIds(List<Long> ids) {
        if (ids.isEmpty() || ids.size() > 30 || ids.stream().anyMatch(id -> id == null || id <= 0)
                || ids.stream().distinct().count() != ids.size()) {
            throw new InvalidRequestException("Chọn từ 1 đến 30 đơn khác nhau.");
        }
    }

    private static String clean(String text) {
        return text == null || text.isBlank() ? null : text.strip();
    }

    private static ResourceConflictException conflict(Order order, String message) {
        return new ResourceConflictException("Đơn " + order.getOrderNumber() + " " + message);
    }
}
