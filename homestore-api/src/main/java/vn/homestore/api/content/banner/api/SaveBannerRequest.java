package vn.homestore.api.content.banner.api;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import vn.homestore.api.content.banner.domain.BannerPlace;

import java.time.LocalDate;

/**
 * @param categoryId opens this category; leave out both ids to open the list of all goods
 * @param opensDiscounts opens the goods that are reduced right now, null counts as false; leave out both ids
 * @param place      null counts as MAIN
 * @param endsOn     last day shown, null to keep it until the owner removes it
 */
public record SaveBannerRequest(
        @NotBlank(message = "Nhập câu ghi trên banner.")
        @Size(max = 80, message = "Câu trên banner dài quá 80 chữ.")
        String title,

        @NotBlank(message = "Chọn ảnh cho banner.")
        String wideImageUrl,

        @NotBlank(message = "Chọn ảnh cho điện thoại.")
        String phoneImageUrl,

        Long categoryId,

        Long productId,

        Boolean opensDiscounts,
        BannerPlace place,

        @NotNull(message = "Chọn ngày bắt đầu.")
        LocalDate startsOn,

        LocalDate endsOn
) {
}
