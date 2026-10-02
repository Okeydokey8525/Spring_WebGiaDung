package vn.homestore.api.identity.infrastructure;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import vn.homestore.api.identity.domain.UserAccount;
import vn.homestore.api.identity.domain.UserRole;

@Component
public class AdminAccountInitializer implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminAccountInitializer.class);
    public static final String DEFAULT_ADMIN_EMAIL = "admin@homestore.vn";
    public static final String DEFAULT_USER_EMAIL = "leducluong.08052005@gmail.com";
    public static final String DEFAULT_ADMIN_PASSWORD = "Admin@123456";

    private final UserAccountRepository userAccountRepository;
    private final PasswordEncoder passwordEncoder;

    public AdminAccountInitializer(
            UserAccountRepository userAccountRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.userAccountRepository = userAccountRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        String encodedPassword = passwordEncoder.encode(DEFAULT_ADMIN_PASSWORD);

        // 1. Ensure admin@homestore.vn
        userAccountRepository.findByEmail(DEFAULT_ADMIN_EMAIL).ifPresentOrElse(
                account -> {
                    account.setRole(UserRole.ADMIN);
                    account.setPasswordHash(encodedPassword);
                    userAccountRepository.saveAndFlush(account);
                    log.info("Default admin account updated: email={}, role=ADMIN", DEFAULT_ADMIN_EMAIL);
                },
                () -> {
                    UserAccount adminAccount = new UserAccount(
                            "Quản Trị Viên HomeStore",
                            DEFAULT_ADMIN_EMAIL,
                            encodedPassword,
                            UserRole.ADMIN
                    );
                    userAccountRepository.saveAndFlush(adminAccount);
                    log.info("Default admin account created: email={}, role=ADMIN", DEFAULT_ADMIN_EMAIL);
                }
        );

        // 2. Ensure leducluong.08052005@gmail.com is ADMIN
        userAccountRepository.findByEmail(DEFAULT_USER_EMAIL).ifPresent(account -> {
            account.setRole(UserRole.ADMIN);
            account.setPasswordHash(encodedPassword);
            userAccountRepository.saveAndFlush(account);
            log.info("Account {} set to role ADMIN with verified password hash.", DEFAULT_USER_EMAIL);
        });
    }
}
