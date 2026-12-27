package vn.homestore.api.identity.api;

import vn.homestore.api.identity.domain.StaffPart;
import vn.homestore.api.identity.domain.UserAccount;
import vn.homestore.api.identity.domain.UserRole;

import java.util.List;

/** @param waitingForFirstLogin still has the temporary password */
public record StaffResponse(
        Long id,
        String fullName,
        String email,
        boolean owner,
        List<StaffPart> parts,
        boolean active,
        boolean waitingForFirstLogin
) {

    public static StaffResponse from(UserAccount account) {
        return new StaffResponse(
                account.getId(), account.getFullName(), account.getEmail(), account.getRole() == UserRole.ADMIN,
                account.getParts().stream().sorted().toList(), account.isActive(), account.isMustChangePassword());
    }
}
