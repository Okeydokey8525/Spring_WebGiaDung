package vn.homestore.api.identity.application;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.homestore.api.common.error.InvalidRequestException;
import vn.homestore.api.common.error.ResourceConflictException;
import vn.homestore.api.common.error.ResourceNotFoundException;
import vn.homestore.api.identity.api.CreateStaffRequest;
import vn.homestore.api.identity.api.SaveStaffRequest;
import vn.homestore.api.identity.api.StaffResponse;
import vn.homestore.api.identity.api.TemporaryPasswordResponse;
import vn.homestore.api.identity.domain.UserAccount;
import vn.homestore.api.identity.domain.UserRole;
import vn.homestore.api.identity.infrastructure.UserAccountRepository;
import vn.homestore.api.identity.security.LoginLimiter;

import java.security.SecureRandom;
import java.util.List;

/**
 * Accounts that open the admin site. Nobody can lock or demote themselves, and every change first makes sure whoever
 * asks is still an active owner. Together that always leaves the shop at least one owner.
 */
@Service
@Transactional
public class StaffService {

    private static final List<UserRole> SHOP_ROLES = List.of(UserRole.STAFF, UserRole.ADMIN);
    /** No letters or digits that look alike: the password is read off one phone and typed into another. */
    private static final String PASSWORD_LETTERS = "abcdefghjkmnpqrstuvwxyz23456789";
    private static final int PASSWORD_LENGTH = 10;

    private final UserAccountRepository accounts;
    private final PasswordEncoder passwordEncoder;
    private final LoginLimiter loginLimiter;
    private final SecureRandom random = new SecureRandom();

    public StaffService(UserAccountRepository accounts, PasswordEncoder passwordEncoder, LoginLimiter loginLimiter) {
        this.accounts = accounts;
        this.passwordEncoder = passwordEncoder;
        this.loginLimiter = loginLimiter;
    }

    @Transactional(readOnly = true)
    public List<StaffResponse> list() {
        return accounts.findAllByRoleInOrderByIdAsc(SHOP_ROLES).stream().map(StaffResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public StaffResponse get(Long id) {
        return StaffResponse.from(find(id));
    }

    public TemporaryPasswordResponse create(CreateStaffRequest request) {
        String email = AuthService.normalizeEmail(request.email());
        if (accounts.existsByEmail(email)) {
            throw emailTaken();
        }
        String password = newPassword();
        UserAccount account = new UserAccount(
                AuthService.normalizeFullName(request.access().fullName()), email, null, UserRole.STAFF);
        account.changePassword(passwordEncoder.encode(password), true);
        giveAccess(account, request.access());
        try {
            return new TemporaryPasswordResponse(StaffResponse.from(accounts.saveAndFlush(account)), password);
        } catch (DataIntegrityViolationException ex) {
            throw emailTaken();
        }
    }

    public StaffResponse update(Long id, SaveStaffRequest request, Long ownerId) {
        requireOwner(ownerId);
        UserAccount account = lockStaff(id);
        if (id.equals(ownerId) && !request.owner()) {
            throw new ResourceConflictException("Không tự bỏ chức vụ quản trị viên của mình được. Nhờ quản trị viên khác làm.");
        }
        account.setFullName(AuthService.normalizeFullName(request.fullName()));
        giveAccess(account, request);
        return StaffResponse.from(accounts.saveAndFlush(account));
    }

    public StaffResponse setActive(Long id, boolean active, Long ownerId) {
        requireOwner(ownerId);
        if (id.equals(ownerId)) {
            throw new ResourceConflictException("Không tự khóa tài khoản của mình được.");
        }
        UserAccount account = lockStaff(id);
        account.setActive(active);
        return StaffResponse.from(accounts.saveAndFlush(account));
    }

    /** For someone who forgot theirs. Whoever is signed in to that account is signed out. */
    public TemporaryPasswordResponse resetPassword(Long id, Long ownerId) {
        requireOwner(ownerId);
        if (id.equals(ownerId)) {
            throw new ResourceConflictException("Đổi mật khẩu của mình ở mục Đổi mật khẩu.");
        }
        UserAccount account = lockStaff(id);
        String password = newPassword();
        account.changePassword(passwordEncoder.encode(password), true);
        accounts.saveAndFlush(account);
        loginLimiter.forget(account.getEmail());
        return new TemporaryPasswordResponse(StaffResponse.from(account), password);
    }

    /** Must be the first query of the transaction: an account read before the lock would keep its old values. */
    private void requireOwner(Long ownerId) {
        if (accounts.lockActiveOwners().stream().noneMatch(owner -> owner.getId().equals(ownerId))) {
            throw new ResourceConflictException("Tài khoản của bạn vừa bị đổi quyền. Tải lại trang.");
        }
    }

    private UserAccount find(Long id) {
        return accounts.findById(id)
                .filter(account -> SHOP_ROLES.contains(account.getRole()))
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy tài khoản này."));
    }

    private UserAccount lockStaff(Long id) {
        return accounts.lockAccount(id)
                .filter(account -> SHOP_ROLES.contains(account.getRole()))
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy tài khoản này."));
    }

    private static void giveAccess(UserAccount account, SaveStaffRequest request) {
        if (request.owner()) {
            account.makeOwner();
            return;
        }
        if (request.parts().isEmpty()) {
            throw new InvalidRequestException("Chọn ít nhất một phần cho tài khoản này làm.");
        }
        account.makeStaff(request.parts());
    }

    private static ResourceConflictException emailTaken() {
        return new ResourceConflictException("Email này đã có tài khoản trên web. Dùng email khác.");
    }

    private String newPassword() {
        return random.ints(PASSWORD_LENGTH, 0, PASSWORD_LETTERS.length())
                .mapToObj(PASSWORD_LETTERS::charAt)
                .collect(StringBuilder::new, StringBuilder::append, StringBuilder::append)
                .toString();
    }
}
