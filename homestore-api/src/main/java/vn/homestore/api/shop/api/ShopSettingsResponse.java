package vn.homestore.api.shop.api;

public record ShopSettingsResponse(
        String phone,
        String zalo,
        String address,
        String openingHours,
        String ownerName,
        String taxCode,
        String bankName,
        String bankAccountNumber,
        String bankAccountName,
        String transferQrUrl,
        boolean isOrderingOpen
) {
}
