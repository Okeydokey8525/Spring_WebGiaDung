package vn.homestore.api.identity.application;

import org.slf4j.LoggerFactory;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.homestore.api.common.error.AuthenticationFailedException;
import vn.homestore.api.common.error.InvalidRequestException;
import vn.homestore.api.common.web.PublicRequestLimits;
import vn.homestore.api.identity.domain.UserAccount;
import vn.homestore.api.identity.domain.UserRole;
import vn.homestore.api.identity.infrastructure.MfaRecoveryRepository;
import vn.homestore.api.identity.infrastructure.MfaResetRepository;
import vn.homestore.api.identity.infrastructure.SecurityMailRepository;
import vn.homestore.api.identity.infrastructure.UserAccountRepository;
import vn.homestore.api.identity.security.MfaCodes;
import vn.homestore.api.identity.security.SignedInUser;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import java.util.stream.IntStream;

@Service
public class MfaService {
    private static final org.slf4j.Logger LOG = LoggerFactory.getLogger(MfaService.class);
    private static final Duration SETUP_LIFETIME = Duration.ofMinutes(10);
    private static final int RECOVERY_COUNT = 8;
    private final UserAccountRepository accounts;
    private final MfaRecoveryRepository recovery;
    private final MfaResetRepository resets;
    private final SecurityMailRepository notifications;
    private final PasswordEncoder passwords;
    private final MfaCodes codes;
    private final PublicRequestLimits limits;

    public record ResetEvent(String reference, String state, Instant issuedAt, Instant completedAt) {}
    public record Status(boolean available, boolean enabled, int remainingRecoveryCodes, List<ResetEvent> resetHistory) {}
    public record Setup(UUID id, String manualKey, String qrDataUrl) {}
    public record PendingSetup(UUID id, long userId, int version, byte[] encryptedSeed, Instant expiresAt) {}
    public record Started(PendingSetup pending, Setup response) {}
    public record PendingReset(PendingSetup setup, long resetId) {}
    public record ResetStarted(PendingReset pending, Setup response) {}
    public record Verified(String email, int version) {}
    public record Enabled(List<String> recoveryCodes, int version) {}

    public MfaService(UserAccountRepository accounts, MfaRecoveryRepository recovery, MfaResetRepository resets,
                      SecurityMailRepository notifications, PasswordEncoder passwords,
                      MfaCodes codes, PublicRequestLimits limits) {
        this.accounts = accounts;
        this.recovery = recovery;
        this.resets = resets;
        this.notifications = notifications;
        this.passwords = passwords;
        this.codes = codes;
        this.limits = limits;
    }

    @Transactional(readOnly = true)
    public Status status(SignedInUser user) {
        long id = user.accountId();
        var history = resets.history(id, user.credentialsVersion()).stream()
                .map(event -> new ResetEvent(event.reference(), event.state(), event.issuedAt(), event.completedAt()))
                .toList();
        return new Status(codes.available(), user.mfaEnabled(), user.mfaEnabled() ? recovery.count(id) : 0, history);
    }

    @Transactional
    public Started begin(SignedInUser user, String password, String currentCode, boolean recentlyVerified) {
        long id = user.accountId();
        limits.use("mfa-setup", Long.toString(id), 6);
        if (!codes.available()) throw new InvalidRequestException("Máy chủ chưa sẵn sàng bật xác thực hai lớp.");

        UserAccount account = locked(id, user.credentialsVersion());
        if (!passwords.matches(password, account.getPasswordHash())) {
            throw new InvalidRequestException("Mật khẩu hiện tại chưa đúng.");
        }
        Instant now = Instant.now();
        if (account.hasMfa() && !recentlyVerified) {
            var step = codes.step(codes.decrypt(id, account.getMfaSecret()), currentCode, account.getMfaLastStep(), now);
            if (step == null) {
                throw new InvalidRequestException("Nhập mã mới từ điện thoại hiện tại hoặc đăng nhập bằng mã khôi phục.");
            }
            account.useMfaStep(step);
        }

        return prepare(account, now.plus(SETUP_LIFETIME));
    }

    @Transactional
    public ResetStarted beginReset(long accountId, int version, Instant loginExpires, String code) {
        limits.use("mfa-reset-start", Long.toString(accountId), 6);
        UserAccount account = locked(accountId, version);
        if (!account.hasMfa() || account.isMustChangePassword()) throw signInAgain();
        byte[] digest = codes.resetDigest(code);
        Long resetId = digest == null ? null : resets.findActive(accountId, version, digest);
        if (resetId == null) throw invalidReset();
        if (!codes.available()) throw new InvalidRequestException("Máy chủ chưa sẵn sàng tạo mã cài đặt.");

        var started = prepare(account, loginExpires);
        return new ResetStarted(new PendingReset(started.pending(), resetId), started.response());
    }

    @Transactional
    public List<String> completeReset(long accountId, int version, PendingReset reset, UUID setupId, String code) {
        var setup = reset == null ? null : reset.setup();
        checkSetup(accountId, version, setup, setupId);
        limits.use("mfa-reset-finish", Long.toString(accountId), 8);
        UserAccount account = locked(accountId, version);
        long accepted = confirmSetup(setup, code);
        if (!resets.complete(reset.resetId(), accountId, version)) throw invalidReset();
        return setNewFactor(account, setup, accepted).recoveryCodes();
    }

    private Started prepare(UserAccount account, Instant expiresAt) {
        long id = account.getId();
        byte[] secret = codes.newSeed();
        UUID setupId = UUID.randomUUID();
        String key = codes.manualKey(secret);
        var pending = new PendingSetup(setupId, id, account.getCredentialsVersion(),
                codes.encrypt(id, secret), expiresAt);
        return new Started(pending, new Setup(setupId, key, codes.qr(account.getEmail(), key)));
    }

    @Transactional
    public Enabled enable(SignedInUser user, PendingSetup setup, UUID setupId, String code) {
        checkSetup(user.accountId(), user.credentialsVersion(), setup, setupId);
        limits.use("mfa-enroll-verify", Long.toString(setup.userId()), 8);
        UserAccount account = locked(setup.userId(), setup.version());
        return setNewFactor(account, setup, confirmSetup(setup, code));
    }

    private void checkSetup(long accountId, int version, PendingSetup setup, UUID setupId) {
        if (setup == null || !setup.id().equals(setupId) || setup.userId() != accountId
                || setup.version() != version || !setup.expiresAt().isAfter(Instant.now())) {
            throw new InvalidRequestException("Phiên cài đặt đã hết hạn. Mở mã QR mới để thử lại.");
        }
    }

    private long confirmSetup(PendingSetup setup, String code) {
        Long accepted = codes.step(codes.decrypt(setup.userId(), setup.encryptedSeed()), code, null, Instant.now());
        if (accepted == null) throw new InvalidRequestException("Mã xác thực chưa đúng. Kiểm tra ngày giờ trên điện thoại.");
        return accepted;
    }

    private Enabled setNewFactor(UserAccount account, PendingSetup setup, long accepted) {
        List<String> backup = IntStream.range(0, RECOVERY_COUNT).mapToObj(ignored -> codes.newRecoveryCode()).toList();
        recovery.replace(setup.userId(), backup.stream().map(codes::recoveryDigest).toList());
        account.setMfa(setup.encryptedSeed(), accepted);
        LOG.info("Staff MFA configured for account id={}", setup.userId());
        return new Enabled(backup, account.getCredentialsVersion());
    }

    @Transactional
    public Verified verify(long accountId, int version, String code) {
        limits.use("mfa-login", Long.toString(accountId), 8);
        UserAccount account = locked(accountId, version);
        if (!account.hasMfa()) throw signInAgain();
        byte[] digest = codes.recoveryDigest(code);
        if (digest != null) {
            if (!recovery.consume(accountId, digest)) throw incorrectCode();
            account.revokeSessions();
            notifications.backupUsed(accountId, account.getEmail());
            LOG.info("Staff MFA recovery code used for account id={}", accountId);
        } else {
            Long step = codes.step(codes.decrypt(accountId, account.getMfaSecret()), code,
                    account.getMfaLastStep(), Instant.now());
            if (step == null) throw incorrectCode();
            account.useMfaStep(step);
        }
        return new Verified(account.getEmail(), account.getCredentialsVersion());
    }

    private UserAccount locked(long id, int version) {
        return accounts.lockAccount(id).filter(account -> account.isActive() && account.getRole() != UserRole.CUSTOMER
                && account.getCredentialsVersion() == version).orElseThrow(MfaService::signInAgain);
    }

    private static AuthenticationFailedException incorrectCode() {
        return new AuthenticationFailedException("Mã không đúng hoặc đã dùng. Thử mã mới.");
    }

    private static AuthenticationFailedException invalidReset() {
        return new AuthenticationFailedException("Mã đặt lại không hợp lệ, đã hết hạn hoặc đã được dùng. Liên hệ người vận hành để xác minh lại.");
    }

    public static AuthenticationFailedException signInAgain() {
        return new AuthenticationFailedException("Phiên xác thực đã hết hạn. Đăng nhập lại để tiếp tục.");
    }
}
