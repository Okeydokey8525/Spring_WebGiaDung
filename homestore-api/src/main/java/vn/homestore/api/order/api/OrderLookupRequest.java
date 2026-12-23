package vn.homestore.api.order.api;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record OrderLookupRequest(
        @NotBlank(message = "Vui lòng nhập mã đơn hàng")
        @Size(max = 32, message = "Mã đơn hàng không hợp lệ")
        String orderNumber,

        @NotBlank(message = "Vui lòng nhập số điện thoại")
        @Size(max = 20, message = "Số điện thoại không hợp lệ")
        String phone
) {
}
