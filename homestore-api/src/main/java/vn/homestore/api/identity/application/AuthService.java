package vn.homestore.api.identity.application;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.homestore.api.common.error.InvalidRequestException;
import vn.homestore.api.common.error.ResourceConflictException;
import vn.homestore.api.common.error.ResourceNotFoundException;
import vn.homestore.api.identity.api.AuthUserResponse;
import vn.homestore.api.identity.api.ChangePasswordRequest;
import vn.homestore.api.identity.api.RegisterRequest;
import vn.homestore.api.identity.api.UpdateProfileRequest;
import vn.homestore.api.identity.domain.UserAccount;
import vn.homestore.api.identity.domain.UserRole;
import vn.homestore.api.identity.infrastructure.UserAccountRepository;

import java.util.Locale;

@Service
public class AuthService {

    private final UserAccountRepository userAccountRepository;
    private final PasswordEncoder passwordEncoder;

    public AuthService(
            UserAccountRepository userAccountRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.userAccountRepository = userAccountRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public AuthUserResponse register(RegisterRequest request) {
        if (!request.password().equals(request.confirmPassword())) {
            throw new InvalidRequestException("Hai lần nhập mật khẩu chưa giống nhau.");
        }

        String fullName = normalizeFullName(request.fullName());
        String email = normalizeEmail(request.email());

        if (userAccountRepository.existsByEmail(email)) {
            throw new ResourceConflictException("Email này đã có tài khoản.");
        }

        UserAccount account = new UserAccount(
                fullName,
                email,
                passwordEncoder.encode(request.password()),
                UserRole.CUSTOMER
        );

        try {
            return AuthUserResponse.from(userAccountRepository.saveAndFlush(account));
        } catch (DataIntegrityViolationException ex) {
            throw new ResourceConflictException("Email này đã có tài khoản.");
        }
    }

    @Transactional(readOnly = true)
    public AuthUserResponse getCurrentUser(String email) {
        UserAccount account = userAccountRepository.findByEmail(normalizeEmail(email))
                .orElseThrow(() -> new ResourceNotFoundException("User account was not found"));

        return AuthUserResponse.from(account);
    }

    @Transactional
    public AuthUserResponse updateProfile(String email, UpdateProfileRequest request) {
        UserAccount account = userAccountRepository.findByEmail(normalizeEmail(email))
                .orElseThrow(() -> new ResourceNotFoundException("User account was not found"));

        account.setFullName(normalizeFullName(request.fullName()));
        return AuthUserResponse.from(userAccountRepository.saveAndFlush(account));
    }

    @Transactional
    public void changePassword(String email, ChangePasswordRequest request) {
        UserAccount account = userAccountRepository.lockAccountByEmail(normalizeEmail(email))
                .orElseThrow(() -> new ResourceNotFoundException("User account was not found"));

        if (!passwordEncoder.matches(request.currentPassword(), account.getPasswordHash())) {
            throw new InvalidRequestException("Mật khẩu hiện tại không chính xác");
        }

        if (!request.newPassword().equals(request.confirmPassword())) {
            throw new InvalidRequestException("Xác nhận mật khẩu mới không khớp");
        }

        if (request.newPassword().equals(request.currentPassword())) {
            throw new InvalidRequestException("Mật khẩu mới phải khác mật khẩu đang dùng");
        }

        account.changePassword(passwordEncoder.encode(request.newPassword()), false);
        userAccountRepository.saveAndFlush(account);
    }

    public static String normalizeEmail(String value) {
        return value.trim().toLowerCase(Locale.ROOT);
    }

    static String normalizeFullName(String value) {
        return value.trim().replaceAll("\\s+", " ");
    }
}
