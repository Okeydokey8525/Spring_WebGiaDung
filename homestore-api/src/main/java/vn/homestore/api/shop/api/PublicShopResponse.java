package vn.homestore.api.shop.api;

/** What every visitor may see. The bank account is not here: only a customer who has to pay gets it. */
public record PublicShopResponse(
        String phone,
        String zalo,
        String address,
        String openingHours,
        String ownerName,
        String taxCode,
        boolean isOrderingOpen
) {
}
