package vn.homestore.api.catalog.goods.api;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

/** Names of the specs the owner is asked for in one category, in order. Empty means "same as the parent category". */
public record CategorySpecs(
        @NotNull
        @Size(max = 6, message = "Mỗi danh mục ghi nhiều nhất 6 thông số.")
        List<@NotBlank(message = "Có dòng thông số để trống.")
        @Size(max = 60, message = "Tên thông số dài quá 60 chữ cái.") String> names
) {
}
