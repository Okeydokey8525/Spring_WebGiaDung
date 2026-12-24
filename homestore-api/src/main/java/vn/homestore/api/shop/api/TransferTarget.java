package vn.homestore.api.shop.api;

/** Where a customer sends the money. Either the QR picture or the account may be missing, never both. */
public record TransferTarget(String bankName, String accountNumber, String accountName, String qrImageUrl) {
}
