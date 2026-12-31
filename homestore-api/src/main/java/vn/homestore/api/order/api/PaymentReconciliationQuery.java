package vn.homestore.api.order.api;

import org.springframework.format.annotation.DateTimeFormat;
import vn.homestore.api.common.error.InvalidRequestException;
import vn.homestore.api.order.domain.PaymentMethod;

import java.time.LocalDate;

public record PaymentReconciliationQuery(String q, PaymentMethod method, PaymentReconciliationResponse.Status status,
                                         @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                                         @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
                                         Boolean awaitingCod) {
    public PaymentReconciliationQuery {
        q = q == null ? "" : q.strip();
    }

    public void validate() {
        if (q.length() > 32) throw new InvalidRequestException("Mã đơn tối đa 32 ký tự.");
        if (method != null && method != PaymentMethod.COD && method != PaymentMethod.BANK_TRANSFER) {
            throw new InvalidRequestException("Chọn COD hoặc chuyển khoản.");
        }
        if (from != null && to != null && from.isAfter(to)) {
            throw new InvalidRequestException("Ngày bắt đầu phải trước hoặc trùng ngày kết thúc.");
        }
        if ((from != null && (from.getYear() < 1 || from.getYear() > 9998))
                || (to != null && (to.getYear() < 1 || to.getYear() > 9998))) {
            throw new InvalidRequestException("Ngày lọc nằm ngoài phạm vi hỗ trợ.");
        }
    }
}
