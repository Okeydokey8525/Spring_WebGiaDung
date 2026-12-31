package vn.homestore.api.identity.application;

import org.apache.commons.codec.digest.DigestUtils;
import org.springframework.mail.MailException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.homestore.api.common.error.InvalidRequestException;
import vn.homestore.api.common.web.PublicRequestLimits;
import vn.homestore.api.identity.domain.UserRole;
import vn.homestore.api.identity.infrastructure.SecurityEmailSender;
import vn.homestore.api.identity.infrastructure.SecurityMailRepository;
import vn.homestore.api.identity.infrastructure.UserAccountRepository;
import vn.homestore.api.identity.security.SignedInUser;

import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Locale;
import java.util.UUID;

@Service
public class SecurityEmailVerification {
    private static final Duration LIFETIME = Duration.ofMinutes(10);
    private final SecureRandom random = new SecureRandom();
    private final UserAccountRepository accounts;
    private final SecurityMailRepository email;
    private final SecurityEmailSender sender;
    private final PublicRequestLimits limits;

    public record Status(String email, Instant verifiedAt, boolean available, boolean needsRecentMfa) {}
    public record Pending(long userId, int version, String email, UUID salt, byte[] digest, Instant expiresAt) {}

    public SecurityEmailVerification(UserAccountRepository accounts, SecurityMailRepository email,
                                     SecurityEmailSender sender, PublicRequestLimits limits) {
        this.accounts = accounts;
        this.email = email;
        this.sender = sender;
        this.limits = limits;
    }

    public Status status(SignedInUser user, boolean freshMfa) {
        return new Status(user.getUsername(), email.verifiedAt(user.accountId(), user.getUsername()), sender.ready(), !freshMfa);
    }

    public void sendTest(SignedInUser user) {
        if (!user.mfaEnabled() || !sender.ready()) throw new InvalidRequestException("Máy chủ chưa sẵn sàng gửi thư thử.");
        limits.use("security-email-test", Long.toString(user.accountId()), 3);
        if (!email.queueForVerifiedEmail(user.accountId(), user.getUsername(), SecurityMailRepository.Event.TEST_ALERT)) {
            throw new InvalidRequestException("Xác minh email trước khi gửi thư thử.");
        }
    }

    public Pending start(SignedInUser user, boolean freshMfa) {
        if (!user.mfaEnabled() || !freshMfa) {
            throw new InvalidRequestException("Đăng nhập lại bằng xác thực hai lớp để xác minh email.");
        }
        if (!sender.ready()) throw new InvalidRequestException("Máy chủ chưa sẵn sàng gửi email.");
        limits.use("security-email-start", Long.toString(user.accountId()), 3);
        String address = user.getUsername();
        if (email.verifiedAt(user.accountId(), address) != null) {
            throw new InvalidRequestException("Email này đã được xác minh.");
        }
        String code = String.format(Locale.ROOT, "%08d", random.nextInt(100_000_000));
        UUID salt = UUID.randomUUID();
        try {
            sender.sendVerification(address, code);
        } catch (MailException failure) {
            throw new InvalidRequestException("Chưa gửi được email xác minh. Vui lòng thử lại sau.");
        }
        return new Pending(user.accountId(), user.credentialsVersion(), address, salt, digest(salt, code), Instant.now().plus(LIFETIME));
    }

    @Transactional
    public void confirm(SignedInUser user, Pending pending, String code) {
        limits.use("security-email-confirm", Long.toString(user.accountId()), 5);
        if (pending == null || pending.userId() != user.accountId() || pending.version() != user.credentialsVersion()
                || !pending.expiresAt().isAfter(Instant.now())) {
            throw new InvalidRequestException("Phiên xác minh đã hết hạn. Yêu cầu gửi lại thư xác minh.");
        }
        if (!MessageDigest.isEqual(pending.digest(), digest(pending.salt(), code))) {
            throw new InvalidRequestException("Mã xác minh email chưa đúng.");
        }
        var account = accounts.lockAccount(user.accountId()).filter(current -> current.isActive()
                && current.getRole() != UserRole.CUSTOMER && current.hasMfa() && !current.isMustChangePassword()
                && current.getCredentialsVersion() == pending.version() && current.getEmail().equals(pending.email()))
                .orElseThrow(MfaService::signInAgain);
        if (email.verifiedAt(account.getId(), pending.email()) == null) email.markVerified(account.getId(), pending.email());
    }

    private static byte[] digest(UUID salt, String code) {
        return DigestUtils.sha256(salt + ":" + code);
    }
}
