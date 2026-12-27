package vn.homestore.api.identity.api;

import vn.homestore.api.identity.domain.StaffPart;
import vn.homestore.api.identity.domain.UserAccount;
import vn.homestore.api.identity.domain.UserRole;

import java.util.List;

/** @param parts admin parts this account may open; an owner gets all of them */
public record AuthUserResponse(
        Long id,
        String fullName,
        String email,
        UserRole role,
        List<StaffPart> parts,
        boolean mustChangePassword
) {

    public static AuthUserResponse from(UserAccount account) {
        return new AuthUserResponse(
                account.getId(),
                account.getFullName(),
                account.getEmail(),
                account.getRole(),
                account.getRole() == UserRole.ADMIN
                        ? List.of(StaffPart.values()) : account.getParts().stream().sorted().toList(),
                account.isMustChangePassword()
        );
    }
}
