package vn.homestore.api.content.home.api;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import vn.homestore.api.content.home.domain.HomeSection;

import java.util.List;

/**
 * @param sections every section exactly once, in the order customers see them
 * @param pinnedCategoryIds groups that always come first, in this order
 * @param hiddenCategoryIds groups without a block
 */
public record SaveHomeRequest(
        @NotNull(message = "Thiếu danh sách các phần.")
        List<@Valid @NotNull Section> sections,

        @NotNull(message = "Thiếu danh sách nhóm ghim.")
        List<@NotNull Long> pinnedCategoryIds,

        @NotNull(message = "Thiếu danh sách nhóm ẩn.")
        List<@NotNull Long> hiddenCategoryIds,

        @NotNull(message = "Nhập số món.")
        @Min(value = 3, message = "Ít nhất 3 món.")
        @Max(value = 10, message = "Nhiều nhất 10 món.")
        Integer bestSellerMinimum
) {

    public record Section(@NotNull HomeSection key, boolean shown) {
    }
}
