package vn.homestore.api.shop.api;

import java.util.List;

/** What every visitor may see. The bank account is not here: only a customer who has to pay gets it. */
public record PublicShopResponse(
        String phone,
        String zalo,
        String messengerUrl,
        String address,
        String openingHours,
        String ownerName,
        String taxCode,
        List<String> promises,
        boolean isOrderingOpen,
        ShopFooter footer
) {
}
