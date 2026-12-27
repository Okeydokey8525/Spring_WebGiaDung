package vn.homestore.api.identity.api;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import vn.homestore.api.identity.domain.StaffPart;

import java.util.Set;

/** @param parts ignored for an owner, who may open everything */
public record SaveStaffRequest(
        @NotBlank(message = "Nhập tên người dùng tài khoản này.")
        @Size(max = 120, message = "Tên dài quá, tối đa 120 chữ.")
        String fullName,
        boolean owner,
        @NotNull(message = "Chọn phần được làm.")
        Set<StaffPart> parts
) {
}
