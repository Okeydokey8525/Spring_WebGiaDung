package vn.homestore.api.catalog.goods.api;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** One line of the spec table, for example "Chất liệu" and "Gang đúc". */
public record GoodsSpec(
        @NotBlank(message = "Nhập tên thông số.")
        @Size(max = 60, message = "Tên thông số dài quá 60 chữ cái.")
        String name,

        @NotBlank(message = "Nhập nội dung thông số.")
        @Size(max = 120, message = "Thông số dài quá 120 chữ cái.")
        String value
) {
}
