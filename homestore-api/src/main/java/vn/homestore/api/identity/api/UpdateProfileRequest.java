package vn.homestore.api.identity.api;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record UpdateProfileRequest(
        @NotBlank(message = "Họ và tên không được để trống")
        @Size(max = 120, message = "Họ và tên không được vượt quá 120 ký tự")
        String fullName
) {
}
