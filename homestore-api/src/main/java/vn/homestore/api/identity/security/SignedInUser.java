package vn.homestore.api.identity.security;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.User;
import vn.homestore.api.identity.domain.StaffPart;
import vn.homestore.api.identity.domain.UserAccount;
import vn.homestore.api.identity.domain.UserRole;

import java.util.List;
import java.util.Optional;
import java.util.stream.Stream;

/** The account behind a session. {@link ActiveAccountFilter} compares it with the database on every request. */
public class SignedInUser extends User {

    private final Long accountId;
    private final String fullName;
    private final int credentialsVersion;
    private final boolean mfaEnabled;

    SignedInUser(UserAccount account) {
        super(account.getEmail(), account.getPasswordHash(), account.isActive(), true, true, true, authorities(account));
        this.accountId = account.getId();
        this.fullName = account.getFullName();
        this.credentialsVersion = account.getCredentialsVersion();
        this.mfaEnabled = account.hasMfa();
    }

    /** Someone still using a password that another person picked gets no admin rights until they choose their own. */
    private static List<GrantedAuthority> authorities(UserAccount account) {
        if (account.isMustChangePassword()) {
            return List.of();
        }
        Stream<String> parts = account.getRole() == UserRole.STAFF
                ? account.getParts().stream().map(StaffPart::authority) : Stream.empty();
        return Stream.concat(Stream.of("ROLE_" + account.getRole()), parts)
                .<GrantedAuthority>map(SimpleGrantedAuthority::new)
                .toList();
    }

    public static Optional<SignedInUser> current() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        return authentication != null && authentication.getPrincipal() instanceof SignedInUser user
                ? Optional.of(user) : Optional.empty();
    }

    public Long accountId() {
        return accountId;
    }

    public String fullName() {
        return fullName;
    }

    public int credentialsVersion() {
        return credentialsVersion;
    }

    public boolean mfaEnabled() {
        return mfaEnabled;
    }
}
