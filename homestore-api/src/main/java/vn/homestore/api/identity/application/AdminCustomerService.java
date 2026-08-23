package vn.homestore.api.identity.application;

import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.homestore.api.common.error.ResourceNotFoundException;
import vn.homestore.api.identity.api.AdminCustomerResponse;
import vn.homestore.api.identity.domain.UserAccount;
import vn.homestore.api.identity.infrastructure.UserAccountRepository;
import vn.homestore.api.order.domain.Order;
import vn.homestore.api.order.domain.OrderStatus;
import vn.homestore.api.order.infrastructure.OrderRepository;

import java.math.BigDecimal;
import java.util.List;

@Service
public class AdminCustomerService {

    private final UserAccountRepository userAccountRepository;
    private final OrderRepository orderRepository;

    public AdminCustomerService(
            UserAccountRepository userAccountRepository,
            OrderRepository orderRepository
    ) {
        this.userAccountRepository = userAccountRepository;
        this.orderRepository = orderRepository;
    }

    @Transactional(readOnly = true)
    public List<AdminCustomerResponse> getAllCustomers() {
        List<UserAccount> accounts = userAccountRepository.findAll(Sort.by(Sort.Direction.DESC, "createdAt"));

        return accounts.stream().map(account -> {
            List<Order> userOrders = orderRepository.findAllByUserId(account.getId());
            long totalOrders = userOrders.size();
            BigDecimal totalSpent = userOrders.stream()
                    .filter(o -> o.getOrderStatus() != OrderStatus.CANCELLED)
                    .map(Order::getTotalAmount)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);

            return new AdminCustomerResponse(
                    account.getId(),
                    account.getFullName(),
                    account.getEmail(),
                    account.getRole(),
                    account.isActive(),
                    totalOrders,
                    totalSpent,
                    account.getCreatedAt()
            );
        }).toList();
    }

    @Transactional
    public void updateCustomerStatus(Long id, boolean active) {
        UserAccount account = userAccountRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy tài khoản người dùng với ID: " + id));

        account.setActive(active);
        userAccountRepository.saveAndFlush(account);
    }
}
