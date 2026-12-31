package vn.homestore.api.content.home.api;

import vn.homestore.api.catalog.product.api.PublicProductSummaryResponse;
import vn.homestore.api.content.home.domain.HomeSection;

import java.util.List;

/**
 * @param sections what to show, top to bottom
 * @param blockCategoryIds top level categories that get their own block, in order
 * @param soldThisWeek goods ordered most in the last 7 days; empty while too few different goods were ordered
 * @param soldToday the same for today
 * @param soldThisMonth the same for the last 30 days
 */
public record HomeResponse(
        List<HomeSection> sections,
        List<Long> blockCategoryIds,
        List<PublicProductSummaryResponse> soldToday,
        List<PublicProductSummaryResponse> soldThisWeek,
        List<PublicProductSummaryResponse> soldThisMonth
) {
}
