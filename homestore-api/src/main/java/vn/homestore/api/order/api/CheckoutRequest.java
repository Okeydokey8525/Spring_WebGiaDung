package vn.homestore.api.order.api;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import vn.homestore.api.order.domain.PaymentMethod;

import java.math.BigDecimal;
import java.util.List;

public record CheckoutRequest(
        @NotBlank(message = "Vui lòng nhập họ tên người nhận")
        @Size(max = 120, message = "Họ tên không được vượt quá 120 ký tự")
        String customerName,

        @Email(message = "Email không hợp lệ")
        @Size(max = 320, message = "Email không được vượt quá 320 ký tự")
        String customerEmail,

        @NotBlank(message = "Vui lòng nhập số điện thoại")
        @Size(max = 20, message = "Số điện thoại không hợp lệ")
        String customerPhone,

        @NotBlank(message = "Vui lòng nhập địa chỉ nhận hàng")
        @Size(max = 255, message = "Địa chỉ không được vượt quá 255 ký tự")
        String shippingAddressLine1,

        @NotBlank(message = "Vui lòng nhập phường/xã")
        @Size(max = 100, message = "Phường/xã không được vượt quá 100 ký tự")
        String shippingWard,

        @Size(max = 100, message = "Quận/huyện không được vượt quá 100 ký tự")
        String shippingDistrict,

        @NotBlank(message = "Vui lòng nhập tỉnh/thành phố")
        @Size(max = 100, message = "Tỉnh/thành phố không được vượt quá 100 ký tự")
        String shippingProvince,

        @Size(max = 500, message = "Ghi chú không được vượt quá 500 ký tự")
        String orderNotes,

        @NotNull(message = "Vui lòng chọn cách thanh toán")
        PaymentMethod paymentMethod,

        /* Same key on a repeated submit returns the order that was already created. */
        @Pattern(regexp = "[A-Za-z0-9-]{16,64}", message = "Mã phiên đặt hàng không hợp lệ")
        String checkoutKey,

        /* Subtotal the customer was looking at; a mismatch stops the order instead of charging another price. */
        BigDecimal expectedSubtotal,

        /* "Mua ngay": the order holds only this item and the cart stays as it is. Null: buy what is in the cart. */
        @Valid
        BuyNow buyNow,

        @Size(min = 1, max = 500, message = "Chọn từ 1 đến 500 dòng hàng.")
        List<@NotNull @Positive Long> cartItemIds,

        @Valid DeliveryPoint deliveryPoint
) {

    public CheckoutRequest(String customerName, String customerEmail, String customerPhone,
                           String shippingAddressLine1, String shippingWard, String shippingDistrict,
                           String shippingProvince, String orderNotes, PaymentMethod paymentMethod,
                           String checkoutKey, BigDecimal expectedSubtotal, BuyNow buyNow) {
        this(customerName, customerEmail, customerPhone, shippingAddressLine1, shippingWard, shippingDistrict,
                shippingProvince, orderNotes, paymentMethod, checkoutKey, expectedSubtotal, buyNow, null, null);
    }

    public record BuyNow(
            @NotNull(message = "Chưa chọn món để mua")
            Long variantId,

            @NotNull(message = "Chưa chọn số lượng")
            @Min(value = 1, message = "Số lượng ít nhất là 1")
            @Max(value = 99, message = "Mua trên 99 món thì gọi shop giúp nhé")
            Integer quantity
    ) {
    }
}
