package vn.homestore.api.shop.infrastructure;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Repository;
import vn.homestore.api.catalog.media.application.ImageStorage;
import vn.homestore.api.common.error.InvalidRequestException;
import vn.homestore.api.shop.domain.TransferQr;

import javax.imageio.ImageIO;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Optional;
import java.util.UUID;

@Repository
public class TransferQrStorage {
    public static final String PUBLIC_PATH = "/api/v1/shop/transfer-image";
    private static final String WEB_PREFIX = "/api/backend/v1/shop/transfer-image/";
    private final Path directory;

    public TransferQrStorage(@Value("${homestore.media.directory}") String directory) {
        this.directory = Path.of(directory).toAbsolutePath().normalize().resolve("transfer-qr");
    }

    public String save(byte[] bytes) throws IOException {
        var picture = ImageStorage.read(bytes, 4_000_000);
        TransferQr.account(picture);
        String name = UUID.randomUUID() + ".png";
        Files.createDirectories(directory);
        Path temporary = Files.createTempFile(directory, "upload-", ".tmp");
        try {
            ImageIO.write(picture, "png", temporary.toFile());
            Files.move(temporary, directory.resolve(name));
        } finally {
            Files.deleteIfExists(temporary);
        }
        return url(name);
    }

    public String account(String url) {
        if (!url.startsWith(WEB_PREFIX)) throw missing();
        Path file = find(url.substring(WEB_PREFIX.length())).orElseThrow(TransferQrStorage::missing);
        try {
            return TransferQr.account(ImageIO.read(file.toFile()));
        } catch (IOException ex) {
            throw new UncheckedIOException(ex);
        }
    }

    public Optional<Path> find(String name) {
        if (!name.matches("[0-9a-f-]{36}\\.png")) return Optional.empty();
        return Optional.of(directory.resolve(name)).filter(Files::isRegularFile);
    }

    public static String url(String name) {
        return WEB_PREFIX + name;
    }

    private static InvalidRequestException missing() {
        return new InvalidRequestException("Ảnh mã QR chưa tải lên xong. Chọn lại ảnh đó.");
    }
}
