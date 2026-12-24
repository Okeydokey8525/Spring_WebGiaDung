package vn.homestore.api.shop.api;

import jakarta.validation.constraints.Size;

/** Everything is optional; a blank field takes that piece of information off the web. */
public record SaveShopSettingsRequest(
        @Size(max = 30, message = "Số điện thoại dài quá.")
        String phone,

        @Size(max = 30, message = "Số Zalo dài quá.")
        String zalo,

        @Size(max = 200, message = "Địa chỉ dài quá 200 chữ cái.")
        String address,

        @Size(max = 100, message = "Giờ bán dài quá 100 chữ cái.")
        String openingHours,

        @Size(max = 100, message = "Tên chủ shop dài quá 100 chữ cái.")
        String ownerName,

        @Size(max = 20, message = "Mã số thuế dài quá 20 ký tự.")
        String taxCode,

        @Size(max = 60, message = "Tên ngân hàng dài quá 60 chữ cái.")
        String bankName,

        @Size(max = 30, message = "Số tài khoản dài quá 30 ký tự.")
        String bankAccountNumber,

        @Size(max = 100, message = "Tên chủ tài khoản dài quá 100 chữ cái.")
        String bankAccountName,

        String transferQrUrl
) {
}
