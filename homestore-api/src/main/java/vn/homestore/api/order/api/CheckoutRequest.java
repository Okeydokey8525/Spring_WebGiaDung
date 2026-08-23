package vn.homestore.api.order.api;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import vn.homestore.api.order.domain.PaymentMethod;

public record CheckoutRequest(
        @NotBlank(message = "Customer name is required")
        @Size(max = 120, message = "Customer name must not exceed 120 characters")
        String customerName,

        @NotBlank(message = "Customer email is required")
        @Email(message = "Invalid email format")
        @Size(max = 320, message = "Customer email must not exceed 320 characters")
        String customerEmail,

        @NotBlank(message = "Customer phone is required")
        @Size(max = 20, message = "Customer phone must not exceed 20 characters")
        String customerPhone,

        @NotBlank(message = "Shipping address is required")
        @Size(max = 255, message = "Shipping address must not exceed 255 characters")
        String shippingAddressLine1,

        @Size(max = 100, message = "Ward must not exceed 100 characters")
        String shippingWard,

        @NotBlank(message = "District is required")
        @Size(max = 100, message = "District must not exceed 100 characters")
        String shippingDistrict,

        @NotBlank(message = "Province/City is required")
        @Size(max = 100, message = "Province must not exceed 100 characters")
        String shippingProvince,

        @Size(max = 500, message = "Order notes must not exceed 500 characters")
        String orderNotes,

        @NotNull(message = "Payment method is required")
        PaymentMethod paymentMethod
) {
}
