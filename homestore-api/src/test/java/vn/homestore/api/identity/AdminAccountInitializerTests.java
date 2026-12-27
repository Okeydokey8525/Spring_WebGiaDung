package vn.homestore.api.identity;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import vn.homestore.api.identity.domain.UserAccount;
import vn.homestore.api.identity.domain.UserRole;
import vn.homestore.api.identity.infrastructure.AdminAccountInitializer;
import vn.homestore.api.identity.infrastructure.UserAccountRepository;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@Transactional
class AdminAccountInitializerTests {

    private static final String EMAIL = "first-admin@example.test";

    @Autowired private UserAccountRepository repository;
    @Autowired private PasswordEncoder encoder;

    private void run(String email, String password) {
        new AdminAccountInitializer(repository, encoder, email, password).run(null);
    }

    @Test
    void shouldCreateAdminOnceAndKeepAPasswordChangedLater() {
        run(EMAIL, "first-password-1");
        UserAccount admin = repository.findByEmail(EMAIL).orElseThrow();
        assertThat(admin.getRole()).isEqualTo(UserRole.ADMIN);

        admin.changePassword(encoder.encode("changed-by-owner"), false);
        repository.saveAndFlush(admin);
        run(EMAIL, "first-password-1");

        assertThat(encoder.matches("changed-by-owner", repository.findByEmail(EMAIL).orElseThrow().getPasswordHash())).isTrue();
    }

    @Test
    void shouldNotPromoteAnExistingCustomer() {
        repository.saveAndFlush(new UserAccount("Khách", EMAIL, encoder.encode("customer-pass"), UserRole.CUSTOMER));
        run(EMAIL, "first-password-1");
        assertThat(repository.findByEmail(EMAIL).orElseThrow().getRole()).isEqualTo(UserRole.CUSTOMER);
    }

    @Test
    void shouldSkipWhenNotConfiguredAndRejectShortPassword() {
        long before = repository.count();
        run("", "");
        assertThat(repository.count()).isEqualTo(before);
        assertThatThrownBy(() -> run(EMAIL, "short")).isInstanceOf(IllegalStateException.class);
    }
}
