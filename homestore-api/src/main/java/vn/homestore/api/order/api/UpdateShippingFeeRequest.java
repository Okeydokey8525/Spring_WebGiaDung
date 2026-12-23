package vn.homestore.api.order.api;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

public record UpdateShippingFeeRequest(
        @NotNull(message = "Vui lòng nhập phí vận chuyển, nhập 0 nếu miễn phí")
        @DecimalMin(value = "0", message = "Phí vận chuyển không được âm")
        @DecimalMax(value = "100000000", message = "Phí vận chuyển quá lớn")
        BigDecimal shippingFee
) {
}
