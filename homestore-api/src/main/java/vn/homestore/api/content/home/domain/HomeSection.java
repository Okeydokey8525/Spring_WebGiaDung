package vn.homestore.api.content.home.domain;

/** Parts of the home page the owner can hide and move. Banners always come first, the shop's contacts last. */
public enum HomeSection {
    QUICK_CATEGORIES,
    DISCOUNTS,
    BEST_SELLERS,
    /** "Hôm nay nhà mình cần gì" with the newest goods beside it. */
    NEEDS,
    /** One block per large category group. */
    GROUPS,
    /** Goods this customer looked at before. */
    VIEWED,
    NEWS
}
