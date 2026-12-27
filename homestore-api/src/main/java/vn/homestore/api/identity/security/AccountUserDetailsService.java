package vn.homestore.api.identity.security;

import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.homestore.api.identity.application.AuthService;
import vn.homestore.api.identity.infrastructure.UserAccountRepository;

import java.util.Optional;

@Service
@Transactional(readOnly = true)
public class AccountUserDetailsService implements UserDetailsService {

    private final UserAccountRepository userAccountRepository;

    public AccountUserDetailsService(UserAccountRepository userAccountRepository) {
        this.userAccountRepository = userAccountRepository;
    }

    @Override
    public SignedInUser loadUserByUsername(String username) {
        return userAccountRepository.findByEmail(AuthService.normalizeEmail(username))
                .map(SignedInUser::new)
                .orElseThrow(() -> new UsernameNotFoundException("User account was not found"));
    }

    /** @return the account as it is now, or empty when this session may no longer be used */
    Optional<SignedInUser> refresh(SignedInUser user) {
        return userAccountRepository.findById(user.accountId())
                .map(SignedInUser::new)
                .filter(now -> now.isEnabled() && now.credentialsVersion() == user.credentialsVersion());
    }
}
