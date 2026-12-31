package vn.homestore.api.order.application;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.homestore.api.catalog.product.domain.Product;
import vn.homestore.api.catalog.product.domain.ProductStatus;
import vn.homestore.api.catalog.product.infrastructure.ProductRepository;
import vn.homestore.api.catalog.variant.domain.ProductVariant;
import vn.homestore.api.catalog.variant.domain.VariantStatus;
import vn.homestore.api.catalog.variant.infrastructure.ProductVariantRepository;
import vn.homestore.api.common.error.InvalidRequestException;
import vn.homestore.api.common.error.ResourceConflictException;
import vn.homestore.api.common.error.ResourceNotFoundException;
import vn.homestore.api.identity.security.SignedInUser;
import vn.homestore.api.inventory.api.AdjustStockRequest;
import vn.homestore.api.inventory.application.InventoryService;
import vn.homestore.api.inventory.domain.InventoryItem;
import vn.homestore.api.inventory.infrastructure.InventoryRepository;
import vn.homestore.api.order.api.OrderReturnRequests;
import vn.homestore.api.order.api.OrderReturnsResponse;
import vn.homestore.api.order.domain.Order;
import vn.homestore.api.order.domain.OrderItem;
import vn.homestore.api.order.domain.OrderReturn.Line;
import vn.homestore.api.order.domain.OrderReturn.Mode;
import vn.homestore.api.order.domain.OrderReturn.Status;
import vn.homestore.api.order.domain.OrderReturn.Ticket;
import vn.homestore.api.order.domain.OrderStatus;
import vn.homestore.api.order.domain.PaymentMethod;
import vn.homestore.api.order.domain.PaymentStatus;
import vn.homestore.api.order.infrastructure.OrderItemRepository;
import vn.homestore.api.order.infrastructure.OrderRepository;
import vn.homestore.api.order.infrastructure.OrderReturnRepository;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.TreeMap;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
public class OrderReturnService {
    private final OrderRepository orders;
    private final OrderItemRepository orderItems;
    private final OrderReturnRepository returns;
    private final ProductVariantRepository variants;
    private final ProductRepository products;
    private final InventoryRepository inventoryRows;
    private final InventoryService inventory;

    public OrderReturnService(OrderRepository orders, OrderItemRepository orderItems, OrderReturnRepository returns,
                              ProductVariantRepository variants, ProductRepository products,
                              InventoryRepository inventoryRows, InventoryService inventory) {
        this.orders = orders;
        this.orderItems = orderItems;
        this.returns = returns;
        this.variants = variants;
        this.products = products;
        this.inventoryRows = inventoryRows;
        this.inventory = inventory;
    }

    public OrderReturnsResponse get(long orderId) {
        return read(orders.findById(orderId).orElseThrow(OrderReturnService::missingOrder)).view();
    }

    public OrderReturnsResponse.Replacement replacement(long orderId, String sku) {
        Order order = orders.findById(orderId).orElseThrow(OrderReturnService::missingOrder);
        requireDelivered(order);
        ProductVariant variant = replacementVariant(variants.findBySku(sku.strip()), sku);
        Product product = activeProduct(variant);
        int available = inventoryRows.findByVariantId(variant.getId()).map(InventoryItem::getAvailableQuantity).orElse(0);
        return new OrderReturnsResponse.Replacement(variant.getSku(), product.getName(), variant.getTitle(),
                Math.max(0, available));
    }

    @Transactional
    public OrderReturnsResponse open(long orderId, OrderReturnRequests.Open request) {
        State state = forUpdate(orderId);
        Map<Long, Integer> quantities = byItem(request.items(), OrderReturnRequests.Quantity::orderItemId,
                OrderReturnRequests.Quantity::quantity);
        String reason = request.reason() == null || request.reason().isBlank() ? null : request.reason().strip();
        String key = request.requestId().toString();
        for (Ticket ticket : state.tickets()) {
            if (ticket.requestKey().equals(key)) {
                Map<Long, Integer> original = byItem(state.lines(ticket.id()), Line::orderItemId, Line::quantity);
                if (ticket.mode() != request.mode() || !Objects.equals(reason, ticket.reason()) || !quantities.equals(original)) {
                    throw conflict("Phiếu này đã được lập với nội dung khác.");
                }
                return state.view();
            }
        }
        for (var item : quantities.entrySet()) {
            OrderItem purchased = state.itemsById().get(item.getKey());
            if (purchased == null) throw new InvalidRequestException("Có món không thuộc đơn hàng này.");
            if (item.getValue() > state.remaining(purchased)) {
                throw conflict("Số lượng trả của SKU " + purchased.getSku() + " vượt số còn được trả.");
            }
        }
        returns.open(orderId, key, request.mode(), reason, actor(), quantities);
        return read(state.order()).view();
    }

    @Transactional
    public OrderReturnsResponse inspect(long orderId, long returnId, OrderReturnRequests.Inspection request) {
        State state = forUpdate(orderId);
        Ticket ticket = state.ticket(returnId);
        List<Line> lines = state.lines(returnId);
        Map<Long, Integer> restocks = byItem(request.items(), OrderReturnRequests.Restock::orderItemId,
                OrderReturnRequests.Restock::quantity);
        requireAllLines(lines, restocks);
        if (ticket.status() == Status.INSPECTED || ticket.status() == Status.COMPLETED) {
            if (lines.stream().allMatch(line -> Objects.equals(line.restockQuantity(), restocks.get(line.orderItemId())))) {
                return state.view();
            }
            throw conflict("Phiếu đã kiểm hàng. Số lượng nhập lại đã được ghi nhận.");
        }
        if (ticket.status() != Status.OPEN) throw conflict("Phiếu này đã hủy.");

        Map<Long, Integer> stockChanges = new TreeMap<>();
        for (Line line : lines) {
            int restock = restocks.get(line.orderItemId());
            if (restock > line.quantity()) throw new InvalidRequestException("Số nhập lại không được lớn hơn số khách trả.");
            if (restock > 0) stockChanges.merge(state.itemsById().get(line.orderItemId()).getVariantId(), restock, Math::addExact);
        }
        stockChanges.forEach((variant, quantity) -> inventory.adjustByHand(variant, new AdjustStockRequest(quantity)));
        returns.inspect(returnId, restocks, actor());
        return read(state.order()).view();
    }

    @Transactional
    public OrderReturnsResponse refund(long orderId, long returnId, BigDecimal amount) {
        State state = forUpdate(orderId);
        Ticket ticket = state.ticket(returnId);
        if (ticket.mode() != Mode.REFUND) throw conflict("Phiếu này dùng để đổi hàng.");
        if (ticket.status() == Status.COMPLETED && amount.compareTo(ticket.refundAmount()) == 0) return state.view();
        requireInspected(ticket);

        if (state.awaitingCod()) throw conflict("Đơn đang chờ tiền COD. Ghi nhận đủ tiền trong Đối soát trước khi chốt hoàn.");
        BigDecimal limit = state.refundLimit(state.lines(returnId));
        if (amount.compareTo(limit) > 0 || (limit.signum() > 0 && amount.signum() <= 0)) {
            throw new InvalidRequestException("Nhập khoản hoàn hợp lệ trong giới hạn tiền hàng của phiếu.");
        }
        returns.complete(returnId, amount, actor());
        return read(state.order()).view();
    }

    @Transactional
    public OrderReturnsResponse exchange(long orderId, long returnId, OrderReturnRequests.Exchange request) {
        State state = forUpdate(orderId);
        Ticket ticket = state.ticket(returnId);
        if (ticket.mode() != Mode.EXCHANGE) throw conflict("Phiếu này dùng để hoàn tiền.");
        List<Line> lines = state.lines(returnId);
        Map<Long, String> chosen = byItem(request.items(), OrderReturnRequests.Replacement::orderItemId,
                item -> item.sku().strip().toUpperCase(Locale.ROOT));
        requireAllLines(lines, chosen);

        if (ticket.status() == Status.COMPLETED
                && lines.stream().allMatch(line -> chosen.get(line.orderItemId()).equalsIgnoreCase(line.replacementSku()))) {
            return state.view();
        }
        requireInspected(ticket);
        Map<String, ProductVariant> replacementBySku = new HashMap<>();
        for (String sku : chosen.values().stream().distinct().sorted().toList()) {
            ProductVariant variant = replacementVariant(variants.lockBySku(sku), sku);
            activeProduct(variant);
            replacementBySku.put(sku, variant);
        }
        Map<Long, Integer> outgoing = new TreeMap<>();
        for (Line line : lines) {
            ProductVariant variant = replacementBySku.get(chosen.get(line.orderItemId()));
            outgoing.merge(variant.getId(), line.quantity(), Math::addExact);
        }
        for (var row : outgoing.entrySet()) {
            long variantId = row.getKey();
            inventory.lockStock(variantId);
            var stock = inventory.getInventoryByVariantId(variantId);
            if (stock.availableQuantity() < row.getValue()) {
                throw conflict("SKU " + stock.sku() + " không đủ hàng để đổi.");
            }
        }
        for (Line line : lines) {
            ProductVariant variant = replacementBySku.get(chosen.get(line.orderItemId()));
            returns.replace(returnId, line.orderItemId(), variant.getId(), variant.getSku());
        }
        outgoing.forEach((variant, quantity) -> inventory.adjustByHand(variant, new AdjustStockRequest(-quantity)));
        returns.complete(returnId, null, actor());
        return read(state.order()).view();
    }

    @Transactional
    public OrderReturnsResponse cancel(long orderId, long returnId) {
        State state = forUpdate(orderId);
        Ticket ticket = state.ticket(returnId);
        if (ticket.status() == Status.CANCELLED) return state.view();
        if (ticket.status() != Status.OPEN) throw conflict("Chỉ hủy được phiếu chưa kiểm hàng.");
        returns.cancel(returnId);
        return read(state.order()).view();
    }

    /** The parent order lock serializes quantity limits, restocking and settlement across all of its return tickets. */
    private State forUpdate(long orderId) {
        Order order = orders.findByIdForUpdate(orderId).orElseThrow(OrderReturnService::missingOrder);
        requireDelivered(order);
        return read(order);
    }

    private State read(Order order) {
        List<Ticket> tickets = returns.tickets(order.getId());
        Map<Long, List<Line>> lines = returns.lines(order.getId()).stream().collect(Collectors.groupingBy(Line::returnId));
        List<OrderItem> items = orderItems.findAllByOrderId(order.getId()).stream()
                .sorted(Comparator.comparing(OrderItem::getId)).toList();
        Map<Long, OrderItem> itemsById = items.stream().collect(Collectors.toMap(OrderItem::getId, Function.identity()));
        Map<Long, Integer> claimed = new HashMap<>();
        BigDecimal refunded = BigDecimal.ZERO;
        for (Ticket ticket : tickets) {
            if (ticket.refundAmount() != null) refunded = refunded.add(ticket.refundAmount());
            if (ticket.status() == Status.CANCELLED) continue;
            for (Line line : lines.getOrDefault(ticket.id(), List.of())) {
                claimed.merge(line.orderItemId(), line.quantity(), Math::addExact);
            }
        }
        return new State(order, items, itemsById, tickets, lines, claimed, refunded);
    }

    private record State(Order order, List<OrderItem> items, Map<Long, OrderItem> itemsById, List<Ticket> tickets,
                         Map<Long, List<Line>> linesByReturn, Map<Long, Integer> claimed, BigDecimal refunded) {
        int remaining(OrderItem item) {
            return item.getQuantity() - claimed.getOrDefault(item.getId(), 0);
        }

        List<Line> lines(long id) {
            return linesByReturn.getOrDefault(id, List.of());
        }

        Ticket ticket(long id) {
            return tickets.stream().filter(ticket -> ticket.id() == id).findFirst()
                    .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phiếu đổi trả của đơn này."));
        }

        BigDecimal refundLimit(List<Line> lines) {
            if (order.getPaymentStatus() != PaymentStatus.PAID || order.getSubtotal().signum() <= 0) return BigDecimal.ZERO;
            BigDecimal gross = lines.stream().map(line -> itemsById.get(line.orderItemId()).getUnitPrice()
                            .multiply(BigDecimal.valueOf(line.quantity())))
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            BigDecimal paidGoods = order.getSubtotal().subtract(order.getDiscountAmount()).max(BigDecimal.ZERO);
            BigDecimal limit = gross.min(order.getSubtotal()).multiply(paidGoods)
                    .divide(order.getSubtotal(), 0, RoundingMode.DOWN);
            return limit.min(paidGoods.subtract(refunded)).max(BigDecimal.ZERO);
        }

        boolean awaitingCod() {
            return order.getPaymentMethod() == PaymentMethod.COD
                    && (order.getPaymentStatus() == PaymentStatus.PENDING || order.getPaymentStatus() == PaymentStatus.FAILED)
                    && order.getTotalAmount().signum() > 0;
        }

        OrderReturnsResponse view() {
            return new OrderReturnsResponse(order.getOrderStatus() == OrderStatus.DELIVERED, refunded,
                    items.stream().map(item -> new OrderReturnsResponse.Returnable(item.getId(), item.getProductName(),
                            item.getVariantTitle(), item.getSku(), item.getQuantity(), remaining(item), item.getUnitPrice())).toList(),
                    tickets.stream().map(this::viewTicket).toList());
        }

        private OrderReturnsResponse.Ticket viewTicket(Ticket ticket) {
            List<Line> lines = lines(ticket.id());
            BigDecimal limit = ticket.mode() == Mode.REFUND && ticket.status() == Status.INSPECTED && !awaitingCod()
                    ? refundLimit(lines) : null;
            return new OrderReturnsResponse.Ticket(ticket.id(), ticket.mode(), ticket.status(), ticket.reason(),
                    ticket.refundAmount(), limit, ticket.openedAt(), ticket.inspectedAt(), ticket.completedAt(),
                    ticket.openedBy(), ticket.inspectedBy(), ticket.completedBy(), lines.stream().map(line -> {
                        OrderItem purchased = itemsById.get(line.orderItemId());
                        return new OrderReturnsResponse.Item(line.orderItemId(), purchased.getProductName(),
                                purchased.getVariantTitle(), purchased.getSku(), line.quantity(),
                                line.restockQuantity(), line.replacementSku());
                    }).toList());
        }
    }

    private Product activeProduct(ProductVariant variant) {
        return products.findById(variant.getProductId()).filter(product -> product.getStatus() == ProductStatus.ACTIVE)
                .orElseThrow(() -> conflict("SKU " + variant.getSku() + " đã ngừng bán."));
    }

    private static ProductVariant replacementVariant(Optional<ProductVariant> found, String sku) {
        return found.filter(variant -> variant.getStatus() == VariantStatus.ACTIVE)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy SKU đang bán: " + sku));
    }

    private static void requireDelivered(Order order) {
        if (order.getOrderStatus() != OrderStatus.DELIVERED) throw conflict("Chỉ đổi trả đơn đã giao.");
    }

    private static void requireInspected(Ticket ticket) {
        if (ticket.status() != Status.INSPECTED) throw conflict("Phiếu cần ở trạng thái đã kiểm hàng và chưa xử lý xong.");
    }

    private static <T, V> Map<Long, V> byItem(List<T> items, Function<T, Long> id, Function<T, V> value) {
        Map<Long, V> found = new TreeMap<>();
        for (T item : items) {
            if (found.putIfAbsent(id.apply(item), value.apply(item)) != null) {
                throw new InvalidRequestException("Mỗi dòng hàng chỉ xuất hiện một lần trong phiếu.");
            }
        }
        return found;
    }

    private static void requireAllLines(List<Line> lines, Map<Long, ?> submitted) {
        if (submitted.size() != lines.size() || lines.stream().anyMatch(line -> !submitted.containsKey(line.orderItemId()))) {
            throw new InvalidRequestException("Điền đúng các dòng hàng trong phiếu.");
        }
    }

    private static String actor() {
        return SignedInUser.current().map(SignedInUser::fullName).orElse("Quản trị");
    }

    private static ResourceConflictException conflict(String message) {
        return new ResourceConflictException(message);
    }

    private static ResourceNotFoundException missingOrder() {
        return new ResourceNotFoundException("Không tìm thấy đơn hàng.");
    }
}
