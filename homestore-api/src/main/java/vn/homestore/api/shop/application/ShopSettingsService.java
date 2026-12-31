package vn.homestore.api.shop.application;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.context.SecurityContextHolder;
import vn.homestore.api.common.error.InvalidRequestException;
import vn.homestore.api.common.text.PhoneNumbers;
import vn.homestore.api.shop.api.PublicShopResponse;
import vn.homestore.api.shop.api.SaveShopSettingsRequest;
import vn.homestore.api.shop.api.ShopFooter;
import vn.homestore.api.shop.api.ShopSettingsResponse;
import vn.homestore.api.shop.api.TransferTarget;
import vn.homestore.api.shop.domain.ShopSettings;
import vn.homestore.api.shop.infrastructure.ShopSettingsRepository;
import vn.homestore.api.shop.infrastructure.ShopChangeLog;
import vn.homestore.api.shop.infrastructure.TransferQrStorage;
import vn.homestore.api.common.web.PublicRequestLimits;
import tools.jackson.databind.ObjectMapper;

import java.net.URI;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
public class ShopSettingsService {

    private static final Pattern FACEBOOK_LINK = Pattern.compile(
            "(?:https?://)?(?:(?:www\\.)?m\\.me/|(?:www\\.|m\\.|web\\.)?(?:facebook|messenger)\\.com/(?:messages/)?(?:t/)?)"
                    + "(?:profile\\.php\\?id=(?<id>\\d{5,20})(?:&.*)?|(?!profile\\.php)(?<name>[\\w.]{3,60})/?(?:[?#].*)?)",
            Pattern.CASE_INSENSITIVE);

    private final ShopSettingsRepository repository;
    private final TransferQrStorage qrStorage;
    private final ShopChangeLog changeLog;
    private final AuthenticationManager authenticationManager;
    private final PublicRequestLimits limits;
    private final ObjectMapper json;

    public ShopSettingsService(ShopSettingsRepository repository, TransferQrStorage qrStorage, ShopChangeLog changeLog,
                               AuthenticationManager authenticationManager, PublicRequestLimits limits, ObjectMapper json) {
        this.repository = repository;
        this.qrStorage = qrStorage;
        this.changeLog = changeLog;
        this.authenticationManager = authenticationManager;
        this.limits = limits;
        this.json = json;
    }

    public PublicShopResponse publicInfo() {
        ShopSettings shop = find();
        return new PublicShopResponse(shop.getPhone(), shop.getZalo(), shop.getMessengerUrl(),
                shop.getAddress(), shop.getOpeningHours(),
                shop.getOwnerName(), shop.getTaxCode(), promisesOf(shop), shop.isOrderingOpen(), footerOf(shop));
    }

    public ShopSettingsResponse get() {
        return toResponse(find());
    }

    public boolean isOrderingOpen() {
        return find().isOrderingOpen();
    }

    public boolean usesQr(String url) {
        return url.equals(find().getTransferQrUrl());
    }

    /** Empty while the shop has given neither a QR picture nor an account. */
    public Optional<TransferTarget> transferTarget() {
        ShopSettings shop = find();
        if (shop.getTransferQrUrl() == null && shop.getBankAccountNumber() == null) {
            return Optional.empty();
        }
        return Optional.of(new TransferTarget(shop.getBankName(), shop.getBankAccountNumber(),
                shop.getBankAccountName(), shop.getTransferQrUrl()));
    }

    @Transactional
    public ShopSettingsResponse save(SaveShopSettingsRequest request) {
        String bankName = trimToNull(request.bankName());
        String accountName = trimToNull(request.bankAccountName());
        String accountNumber = trimToNull(request.bankAccountNumber());
        if (accountNumber != null) {
            accountNumber = accountNumber.replaceAll("[\\s.-]", "");
            if (!accountNumber.matches("[0-9A-Za-z]{4,30}")) {
                throw new InvalidRequestException("Số tài khoản chỉ gồm chữ số hoặc chữ cái không dấu.");
            }
            // The bank shows the holder before sending; without it here the customer cannot tell a wrong digit.
            if (bankName == null || accountName == null) {
                throw new InvalidRequestException("Có số tài khoản thì điền cả tên ngân hàng và tên chủ tài khoản.");
            }
        }
        String qrUrl = trimToNull(request.transferQrUrl());
        ShopSettings shop = lockSettings();
        if (!Objects.equals(bankName, shop.getBankName()) || !Objects.equals(accountNumber, shop.getBankAccountNumber())
                || !Objects.equals(accountName, shop.getBankAccountName()) || !Objects.equals(qrUrl, shop.getTransferQrUrl())) {
            if (qrUrl != null && (accountNumber == null || !qrStorage.account(qrUrl).equalsIgnoreCase(accountNumber))) {
                throw new InvalidRequestException("Số tài khoản trong ảnh VietQR phải trùng số tài khoản nhận tiền đã nhập.");
            }
            verifyPaymentPassword(request.paymentPassword());
            shop.updateBank(bankName, accountNumber, accountName, qrUrl);
            changeLog.paymentDetailsChanged();
        }
        shop.updateContact(phone(request.phone(), "Số điện thoại"), phone(request.zalo(), "Số Zalo"),
                messengerUrl(request.messengerUrl()),
                trimToNull(request.address()), trimToNull(request.openingHours()),
                trimToNull(request.ownerName()), trimToNull(request.taxCode()));
        shop.setPromises(promises(request.promises()));
        if (request.footer() != null) {
            shop.setFooterSettings(json.writeValueAsString(normalizeFooter(request.footer())));
        }
        return toResponse(repository.saveAndFlush(shop));
    }

    @Transactional
    public ShopSettingsResponse switchOrdering(boolean isOpen) {
        ShopSettings shop = lockSettings();
        shop.setOrderingOpen(isOpen);
        return toResponse(repository.saveAndFlush(shop));
    }

    private void verifyPaymentPassword(String password) {
        var actor = SecurityContextHolder.getContext().getAuthentication();
        if (actor == null || password == null || password.isBlank()) {
            throw new InvalidRequestException("Nhập mật khẩu hiện tại của chủ shop để lưu thông tin nhận tiền.");
        }
        limits.use("payment-settings", actor.getName(), 8);
        try {
            authenticationManager.authenticate(UsernamePasswordAuthenticationToken.unauthenticated(actor.getName(), password));
        } catch (AuthenticationException ex) {
            throw new InvalidRequestException("Mật khẩu xác nhận thông tin nhận tiền chưa đúng.");
        }
    }

    private ShopSettings lockSettings() {
        return repository.lockSettings().orElseThrow(() -> new IllegalStateException("The row of shop_settings is missing"));
    }

    private ShopSettings find() {
        return repository.findById(ShopSettings.ONLY_ID)
                .orElseThrow(() -> new IllegalStateException("The row of shop_settings is missing"));
    }

    private static String phone(String value, String field) {
        if (value == null || value.isBlank()) {
            return null;
        }
        String phone = PhoneNumbers.normalize(value);
        if (!PhoneNumbers.isValid(phone)) {
            throw new InvalidRequestException(field + " chưa đúng. Số bắt đầu bằng 0, đủ 10 chữ số.");
        }
        return phone;
    }

    /** Takes the address of the page or of its chat, the way it is copied from the browser or the phone. */
    private static String messengerUrl(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        Matcher link = FACEBOOK_LINK.matcher(value.strip());
        if (!link.matches()) {
            throw new InvalidRequestException(
                    "Link Facebook chưa đúng. Mở trang Facebook của shop rồi chép link dạng facebook.com/ten-trang.");
        }
        return "https://m.me/" + (link.group("id") != null ? link.group("id") : link.group("name"));
    }

    private static String promises(List<String> lines) {
        return lines == null ? null : trimToNull(lines.stream()
                .filter(Objects::nonNull)
                .map(line -> line.strip().replaceAll("\\s+", " "))
                .filter(line -> !line.isEmpty())
                .collect(Collectors.joining("\n")));
    }

    private static List<String> promisesOf(ShopSettings shop) {
        return shop.getPromises() == null ? List.of() : shop.getPromises().lines().toList();
    }

    private static String trimToNull(String value) {
        return value == null || value.isBlank() ? null : value.strip();
    }

    private ShopFooter footerOf(ShopSettings shop) {
        return shop.getFooterSettings() == null ? null : json.readValue(shop.getFooterSettings(), ShopFooter.class);
    }

    private static ShopFooter normalizeFooter(ShopFooter footer) {
        String facebook = trimToNull(footer.facebookUrl());
        if (facebook != null) {
            Matcher match = FACEBOOK_LINK.matcher(facebook);
            if (!match.matches() || !facebook.matches("(?i)(?:https?://)?(?:(?:www|m|web)\\.)?facebook\\.com/.*")) {
                throw new InvalidRequestException("Nhập link trang Facebook dạng https://www.facebook.com/ten-trang.");
            }
            facebook = "https://www.facebook.com/" + (match.group("id") == null ? match.group("name")
                    : "profile.php?id=" + match.group("id"));
        }
        String email = trimToNull(footer.supportEmail());
        if (email != null && !email.matches("[A-Za-z0-9.!#$%&'*+/=_^~|-]+@[A-Za-z0-9.-]+")) {
            throw new InvalidRequestException("Nhập một địa chỉ email hỗ trợ công khai.");
        }
        List<ShopFooter.Link> links = footer.links() == null ? List.of() : footer.links().stream()
                .map(link -> new ShopFooter.Link(link.label().strip(), footerUrl(link.url().strip()))).toList();
        return new ShopFooter(trimToNull(footer.tagline()), email, facebook, trimToNull(footer.exploreTitle()),
                trimToNull(footer.helpTitle()), trimToNull(footer.contactTitle()), links);
    }

    private static String footerUrl(String url) {
        try {
            URI parsed = URI.create(url);
            boolean internal = url.startsWith("/") && !url.startsWith("//") && parsed.getRawAuthority() == null
                    && !parsed.getPath().startsWith("//") && parsed.getPath().indexOf('\\') == -1;
            boolean secure = "https".equalsIgnoreCase(parsed.getScheme()) && parsed.getHost() != null
                    && parsed.getUserInfo() == null;
            if (internal || secure) return url;
        } catch (IllegalArgumentException malformed) {
            // Report invalid or unsupported addresses consistently.
        }
        throw new InvalidRequestException("Link chân trang cần là đường dẫn nội bộ bắt đầu bằng / hoặc địa chỉ https://.");
    }

    private ShopSettingsResponse toResponse(ShopSettings shop) {
        return new ShopSettingsResponse(shop.getPhone(), shop.getZalo(), shop.getMessengerUrl(),
                shop.getAddress(), shop.getOpeningHours(),
                shop.getOwnerName(), shop.getTaxCode(), shop.getBankName(), shop.getBankAccountNumber(),
                shop.getBankAccountName(), shop.getTransferQrUrl(), promisesOf(shop), shop.isOrderingOpen(), footerOf(shop));
    }
}
