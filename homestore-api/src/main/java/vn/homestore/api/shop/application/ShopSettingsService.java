package vn.homestore.api.shop.application;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.homestore.api.catalog.media.application.ImageStorage;
import vn.homestore.api.common.error.InvalidRequestException;
import vn.homestore.api.common.text.PhoneNumbers;
import vn.homestore.api.shop.api.PublicShopResponse;
import vn.homestore.api.shop.api.SaveShopSettingsRequest;
import vn.homestore.api.shop.api.ShopSettingsResponse;
import vn.homestore.api.shop.api.TransferTarget;
import vn.homestore.api.shop.domain.ShopSettings;
import vn.homestore.api.shop.infrastructure.ShopSettingsRepository;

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
    private final ImageStorage imageStorage;

    public ShopSettingsService(ShopSettingsRepository repository, ImageStorage imageStorage) {
        this.repository = repository;
        this.imageStorage = imageStorage;
    }

    public PublicShopResponse publicInfo() {
        ShopSettings shop = find();
        return new PublicShopResponse(shop.getPhone(), shop.getZalo(), shop.getMessengerUrl(),
                shop.getAddress(), shop.getOpeningHours(),
                shop.getOwnerName(), shop.getTaxCode(), promisesOf(shop), shop.isOrderingOpen());
    }

    public ShopSettingsResponse get() {
        return toResponse(find());
    }

    public boolean isOrderingOpen() {
        return find().isOrderingOpen();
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
        if (qrUrl != null && !imageStorage.holds(qrUrl)) {
            throw new InvalidRequestException("Ảnh mã QR chưa tải lên xong. Chọn lại ảnh đó.");
        }

        ShopSettings shop = find();
        shop.updateContact(phone(request.phone(), "Số điện thoại"), phone(request.zalo(), "Số Zalo"),
                messengerUrl(request.messengerUrl()),
                trimToNull(request.address()), trimToNull(request.openingHours()),
                trimToNull(request.ownerName()), trimToNull(request.taxCode()));
        shop.updateBank(bankName, accountNumber, accountName, qrUrl);
        shop.setPromises(promises(request.promises()));
        return toResponse(repository.saveAndFlush(shop));
    }

    @Transactional
    public ShopSettingsResponse switchOrdering(boolean isOpen) {
        ShopSettings shop = find();
        shop.setOrderingOpen(isOpen);
        return toResponse(repository.saveAndFlush(shop));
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

    private static ShopSettingsResponse toResponse(ShopSettings shop) {
        return new ShopSettingsResponse(shop.getPhone(), shop.getZalo(), shop.getMessengerUrl(),
                shop.getAddress(), shop.getOpeningHours(),
                shop.getOwnerName(), shop.getTaxCode(), shop.getBankName(), shop.getBankAccountNumber(),
                shop.getBankAccountName(), shop.getTransferQrUrl(), promisesOf(shop), shop.isOrderingOpen());
    }
}
