package vn.homestore.api.order.infrastructure;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import vn.homestore.api.order.domain.Order;
import vn.homestore.api.order.domain.OrderStatus;

import java.util.Optional;

public interface OrderRepository extends JpaRepository<Order, Long> {
    Optional<Order> findByOrderNumber(String orderNumber);
    Page<Order> findAllByUserIdOrderByCreatedAtDesc(Long userId, Pageable pageable);
    java.util.List<Order> findAllByUserId(Long userId);
    Page<Order> findAllByOrderByCreatedAtDesc(Pageable pageable);
    Page<Order> findAllByOrderStatusOrderByCreatedAtDesc(OrderStatus orderStatus, Pageable pageable);
}
