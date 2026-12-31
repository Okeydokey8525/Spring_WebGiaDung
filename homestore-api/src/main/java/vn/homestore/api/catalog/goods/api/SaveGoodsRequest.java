package vn.homestore.api.catalog.goods.api;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.List;

/**
 * Everything the owner fills in on one screen.
 *
 * @param images picture addresses in display order; the first one is shown on product cards
 * @param kinds  sizes or colours; goods without a choice have exactly one
 * @param specs  lines of the spec table in display order; null leaves the stored lines alone
 */
public record SaveGoodsRequest(
        @NotBlank(message = "Nhập tên món.")
        @Size(max = 200, message = "Tên món dài quá 200 chữ.")
        String name,

        @NotNull(message = "Chọn danh mục cho món này.")
        Long categoryId,

        Long brandId,

        @Size(max = 500, message = "Câu giới thiệu dài quá 500 chữ.")
        String shortDescription,

        @Size(max = 20_000, message = "Phần kể thêm dài quá 20.000 chữ.")
        String description,

        boolean onSale,

        @Positive(message = "Cân nặng phải lớn hơn 0.")
        @Max(value = 500_000, message = "Cân nặng lớn quá, xem lại đơn vị gam.")
        Integer weightGrams,

        @Positive(message = "Chiều dài phải lớn hơn 0.")
        @Max(value = 1_000, message = "Chiều dài lớn quá, xem lại đơn vị cm.")
        Integer lengthCm,

        @Positive(message = "Chiều rộng phải lớn hơn 0.")
        @Max(value = 1_000, message = "Chiều rộng lớn quá, xem lại đơn vị cm.")
        Integer widthCm,

        @Positive(message = "Chiều cao phải lớn hơn 0.")
        @Max(value = 1_000, message = "Chiều cao lớn quá, xem lại đơn vị cm.")
        Integer heightCm,

        @NotNull
        @Size(max = 10, message = "Mỗi món tối đa 10 ảnh.")
        List<@NotBlank String> images,

        @NotEmpty(message = "Nhập giá bán.")
        @Size(max = 30, message = "Mỗi món tối đa 30 loại.")
        List<@NotNull @Valid Kind> kinds,

        @Size(max = 20, message = "Mỗi món tối đa 20 thông số.")
        List<@NotNull @Valid GoodsSpec> specs
) {

    /**
     * @param id           null for a kind that is being added
     * @param quantitySeen the stock shown when the owner opened the screen. Only the difference is applied, so an order
     *                     placed in the meantime is not overwritten.
     * @param images       which of the goods pictures show only this kind; a picture belongs to one kind at most
     */
    public record Kind(
            Long id,

            @Size(max = 200, message = "Tên loại dài quá 200 chữ.")
            String title,

            @NotNull(message = "Nhập giá bán.")
            @Positive(message = "Giá bán phải lớn hơn 0.")
            @DecimalMax(value = "1000000000", message = "Giá bán lớn quá, xem lại số 0.")
            BigDecimal price,

            BigDecimal compareAtPrice,

            @NotNull(message = "Nhập số lượng đang có.")
            @PositiveOrZero(message = "Số lượng không được âm.")
            @Max(value = 1_000_000, message = "Số lượng lớn quá, xem lại số 0.")
            Integer quantity,

            Integer quantitySeen,

            List<String> images,

            @Pattern(regexp = "[A-Za-z0-9][A-Za-z0-9._/-]{0,79}", message = "SKU chỉ dùng chữ, số và dấu . _ / -.")
            String sku,

            @Positive(message = "Đường kính phải lớn hơn 0.")
            @Max(value = 1000, message = "Kiểm tra lại đường kính theo cm.")
            Integer diameterCm
    ) {
    }
}
