package vn.homestore.api.catalog.promotion.api;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record SavePromotionRequest(
        @NotBlank(message = "Nhập tên đợt giảm giá.")
        @Size(max = 80, message = "Tên đợt giảm giá dài quá 80 chữ.")
        String name,

        @NotNull(message = "Chọn ngày bắt đầu.")
        LocalDate startsOn,

        @NotNull(message = "Chọn ngày kết thúc.")
        LocalDate endsOn,

        @NotEmpty(message = "Chọn ít nhất một món.")
        @Size(max = 1000, message = "Một đợt chỉ giảm được tối đa 1000 loại hàng.")
        List<@NotNull @Valid Price> prices
) {

    public record Price(
            @NotNull(message = "Có món chưa rõ là loại nào.")
            Long variantId,

            @NotNull(message = "Nhập giá giảm.")
            @Positive(message = "Giá giảm phải lớn hơn 0.")
            @Digits(integer = 12, fraction = 0, message = "Giá giảm không đúng.")
            BigDecimal price
    ) {
    }
}
