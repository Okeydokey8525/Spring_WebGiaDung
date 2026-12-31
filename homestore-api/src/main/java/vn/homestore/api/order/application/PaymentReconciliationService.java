package vn.homestore.api.order.application;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.homestore.api.common.error.InvalidRequestException;
import vn.homestore.api.common.error.ResourceConflictException;
import vn.homestore.api.common.error.ResourceNotFoundException;
import vn.homestore.api.identity.security.SignedInUser;
import vn.homestore.api.order.api.PaymentReconciliationQuery;
import vn.homestore.api.order.api.PaymentReconciliationResponse;
import vn.homestore.api.order.api.PaymentReconciliationResponse.Row;
import vn.homestore.api.order.domain.Order;
import vn.homestore.api.order.domain.OrderStatus;
import vn.homestore.api.order.domain.PaymentMethod;
import vn.homestore.api.order.domain.PaymentStatus;
import vn.homestore.api.order.infrastructure.OrderRepository;
import vn.homestore.api.order.infrastructure.PaymentReconciliationRepository;

import java.math.BigDecimal;
import java.util.List;
import java.util.Objects;

@Service
@Transactional(readOnly = true)
public class PaymentReconciliationService {
    private static final int EXPORT_LIMIT = 10_000;

    private final OrderRepository orders;
    private final PaymentReconciliationRepository checks;

    public PaymentReconciliationService(OrderRepository orders, PaymentReconciliationRepository checks) {
        this.orders = orders;
        this.checks = checks;
    }

    public PaymentReconciliationResponse page(PaymentReconciliationQuery query, int page, int size) {
        query.validate();
        return new PaymentReconciliationResponse(checks.find(query, (long) page * size, size),
                checks.count(query), page, size);
    }

    public List<Row> forExport(PaymentReconciliationQuery query) {
        query.validate();
        List<Row> rows = checks.find(query, 0, EXPORT_LIMIT + 1);
        if (rows.size() > EXPORT_LIMIT) {
            throw new InvalidRequestException("Tệp Excel tối đa 10.000 đơn. Hãy thu hẹp khoảng ngày hoặc bộ lọc.");
        }
        return rows;
    }

    @Transactional
    public Row record(long id, long revision, BigDecimal amount, String reference) {
        Order order = orders.findByIdForUpdate(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng."));
        if (order.getPaymentMethod() == PaymentMethod.COD && order.getOrderStatus().isBeforeShipping()) {
            throw new ResourceConflictException("Đơn COD cần được bàn giao trước khi ghi tiền thực nhận.");
        }
        Row current = row(id);
        String cleanReference = reference == null || reference.isBlank() ? null : reference.strip();
        boolean sameReceipt = current.received() != null && amount.compareTo(current.received()) == 0
                && Objects.equals(current.reference(), cleanReference);
        if (!sameReceipt && current.revision() != revision) {
            throw new ResourceConflictException("Số tiền đối soát đã được cập nhật. Đóng ô nhập và tải lại danh sách.");
        }
        if (!sameReceipt) {
            checks.record(id, amount, cleanReference, SignedInUser.current().map(SignedInUser::fullName).orElse("Quản trị"));
        }
        boolean paymentChanged = updateCodPayment(order, amount);
        return sameReceipt && !paymentChanged ? current : row(id);
    }

    private boolean updateCodPayment(Order order, BigDecimal received) {
        if (order.getPaymentMethod() != PaymentMethod.COD || !order.isShippingFeeConfirmed()
                || order.getOrderStatus() == OrderStatus.CANCELLED || order.getPaymentStatus() == PaymentStatus.REFUNDED) {
            return false;
        }
        // The reconciliation input is cumulative and gross, before any refunds.
        PaymentStatus status = received.compareTo(order.getTotalAmount()) >= 0 ? PaymentStatus.PAID : PaymentStatus.PENDING;
        if (status == order.getPaymentStatus()) return false;
        order.updateStatus(null, status);
        orders.flush(); // The JDBC response query must see the new JPA state in this transaction.
        return true;
    }

    private Row row(long id) {
        return checks.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn COD hoặc chuyển khoản bằng VND."));
    }
}
