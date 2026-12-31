package vn.homestore.api.order.infrastructure;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.homestore.api.order.domain.OrderItem;

import java.util.List;

public interface OrderItemRepository extends JpaRepository<OrderItem, Long> {
    List<OrderItem> findAllByOrderId(Long orderId);
    List<OrderItem> findAllByOrderIdOrderById(Long orderId);
    List<OrderItem> findAllByOrderIdIn(List<Long> orderIds);
}
