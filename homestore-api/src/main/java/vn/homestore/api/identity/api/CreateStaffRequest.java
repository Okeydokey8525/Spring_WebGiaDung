package vn.homestore.api.identity.api;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CreateStaffRequest(
        @NotBlank(message = "Nhập email để đăng nhập.")
        @Email(message = "Email chưa đúng. Ví dụ: lan@gmail.com")
        @Size(max = 320, message = "Email dài quá.")
        String email,
        @Valid
        @NotNull
        SaveStaffRequest access
) {
}
