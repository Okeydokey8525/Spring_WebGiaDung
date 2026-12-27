package vn.homestore.api.content.banner.api;

import vn.homestore.api.content.banner.domain.BannerPlace;
import vn.homestore.api.content.banner.domain.BannerStatus;

import java.time.LocalDate;

/** @param linkName name of the category or product the banner opens, null when it opens the list of all goods */
public record BannerResponse(
        Long id,
        String title,
        String wideImageUrl,
        String phoneImageUrl,
        Long categoryId,
        Long productId,
        boolean opensDiscounts,
        BannerPlace place,
        String linkName,
        LocalDate startsOn,
        LocalDate endsOn,
        BannerStatus status
) {
}
