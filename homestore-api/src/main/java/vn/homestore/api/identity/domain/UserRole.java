package vn.homestore.api.identity.domain;

public enum UserRole {
    CUSTOMER,
    /** Works for the shop and may open only the parts the owner ticked. */
    STAFF,
    /** The shop owner. May do everything, including managing accounts. */
    ADMIN
}
