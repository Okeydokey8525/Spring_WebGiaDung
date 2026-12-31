package vn.homestore.api.shop.api;

import java.util.List;

public record ShopSettingsResponse(
        String phone,
        String zalo,
        String messengerUrl,
        String address,
        String openingHours,
        String ownerName,
        String taxCode,
        String bankName,
        String bankAccountNumber,
        String bankAccountName,
        String transferQrUrl,
        List<String> promises,
        boolean isOrderingOpen,
        ShopFooter footer
) {
}
