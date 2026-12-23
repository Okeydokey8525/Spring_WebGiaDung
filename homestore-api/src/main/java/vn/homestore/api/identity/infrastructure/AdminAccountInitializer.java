package vn.homestore.api.identity.infrastructure;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import vn.homestore.api.identity.application.AuthService;
import vn.homestore.api.identity.domain.UserAccount;
import vn.homestore.api.identity.domain.UserRole;

/**
 * Creates the first admin account from configuration. An account that already exists is never touched,
 * so a password changed by its owner survives restarts and no existing customer is promoted.
 */
@Component
public class AdminAccountInitializer implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminAccountInitializer.class);
    static final int MIN_PASSWORD_LENGTH = 12;

    private final UserAccountRepository userAccountRepository;
    private final PasswordEncoder passwordEncoder;
    private final String adminEmail;
    private final String adminPassword;

    public AdminAccountInitializer(
            UserAccountRepository userAccountRepository,
            PasswordEncoder passwordEncoder,
            @Value("${homestore.admin.email:}") String adminEmail,
            @Value("${homestore.admin.password:}") String adminPassword
    ) {
        this.userAccountRepository = userAccountRepository;
        this.passwordEncoder = passwordEncoder;
        this.adminEmail = adminEmail;
        this.adminPassword = adminPassword;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (adminEmail.isBlank() || adminPassword.isBlank()) {
            log.info("Initial admin account skipped: ADMIN_EMAIL or ADMIN_PASSWORD is not configured");
            return;
        }

        String email = AuthService.normalizeEmail(adminEmail);
        if (userAccountRepository.findByEmail(email).isPresent()) {
            return;
        }
        if (adminPassword.length() < MIN_PASSWORD_LENGTH) {
            throw new IllegalStateException(
                    "ADMIN_PASSWORD must contain at least " + MIN_PASSWORD_LENGTH + " characters");
        }

        userAccountRepository.saveAndFlush(new UserAccount(
                "Quản trị viên",
                email,
                passwordEncoder.encode(adminPassword),
                UserRole.ADMIN
        ));
        log.info("Initial admin account created");
    }
}
