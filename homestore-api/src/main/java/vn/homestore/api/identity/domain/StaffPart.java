package vn.homestore.api.identity.domain;

/** One part of the admin site an owner can give to a staff account. Shop details, accounts and the log stay with owners. */
public enum StaffPart {
    ORDERS,
    CUSTOMERS,
    GOODS,
    CATEGORIES,
    NEWS,
    BANNERS,
    PROMOTIONS,
    SALES;

    public String authority() {
        return "PART_" + name();
    }
}
