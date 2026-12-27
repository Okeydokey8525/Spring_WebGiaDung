package vn.homestore.api.content.banner.api;

import vn.homestore.api.content.banner.domain.BannerPlace;

import java.time.LocalDate;

/** At most one slug is set. Both are null when the banner opens all goods, or when its goods are no longer on sale. */
public record PublicBannerResponse(
        Long id,
        String title,
        String wideImageUrl,
        String phoneImageUrl,
        String categorySlug,
        String productSlug,
        boolean opensDiscounts,
        BannerPlace place,
        LocalDate endsOn
) {
}
