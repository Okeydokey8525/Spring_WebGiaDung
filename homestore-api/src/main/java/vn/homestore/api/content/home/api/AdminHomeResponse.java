package vn.homestore.api.content.home.api;

import vn.homestore.api.content.home.domain.HomeSection;

import java.util.List;

/**
 * @param groups in the order of their blocks: pinned groups first, then by what customers buy and view, hidden ones last
 * @param goodsSoldThisWeek how many different goods were ordered in the last 7 days
 * @param goodsSoldThisMonth the same for the last 30 days
 */
public record AdminHomeResponse(
        List<Section> sections,
        List<Group> groups,
        int bestSellerMinimum,
        int goodsSoldToday,
        int goodsSoldThisWeek,
        int goodsSoldThisMonth
) {

    public record Section(HomeSection key, boolean shown) {
    }

    /**
     * @param bought times customers bought from this group in the last 30 days
     * @param viewed times customers opened its goods in the last 30 days
     * @param hasBlock whether customers see a block for it now
     */
    public record Group(
            Long categoryId,
            String name,
            long productCount,
            Mode mode,
            long bought,
            long viewed,
            boolean hasBlock
    ) {
    }

    public enum Mode { AUTO, PINNED, HIDDEN }
}
