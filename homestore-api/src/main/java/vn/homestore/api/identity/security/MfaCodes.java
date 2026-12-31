package vn.homestore.api.identity.security;

import com.eatthepath.otp.TimeBasedOneTimePasswordGenerator;
import com.google.zxing.BarcodeFormat;
import com.google.zxing.WriterException;
import com.google.zxing.qrcode.QRCodeWriter;
import org.apache.commons.codec.binary.Base32;
import org.apache.commons.codec.digest.DigestUtils;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import vn.homestore.api.common.error.InvalidRequestException;

import javax.crypto.Cipher;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.net.URLEncoder;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.InvalidKeyException;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Locale;

@Component
public class MfaCodes {
    private static final int NONCE_BYTES = 12;
    private static final int SEED_BYTES = 20;
    private static final long STEP_SECONDS = 30;
    private static final String ISSUER = "Gia Dung Tram Ank";
    private final SecureRandom random = new SecureRandom();
    private final TimeBasedOneTimePasswordGenerator totp = new TimeBasedOneTimePasswordGenerator();
    private final SecretKey storageKey;

    public MfaCodes(@Value("${homestore.mfa.key:}") String configuredKey) {
        byte[] decoded = configuredKey.isBlank() ? null : Base64.getDecoder().decode(configuredKey.strip());
        if (decoded != null && decoded.length != 32) {
            throw new IllegalArgumentException("HOMESTORE_MFA_KEY must contain 32 bytes encoded as Base64.");
        }
        storageKey = decoded == null ? null : new SecretKeySpec(decoded, "AES");
    }

    public boolean available() {
        return storageKey != null;
    }

    public byte[] newSeed() {
        byte[] seed = new byte[SEED_BYTES];
        random.nextBytes(seed);
        return seed;
    }

    public String manualKey(byte[] seed) {
        return new Base32().encodeToString(seed).replace("=", "");
    }

    public String qr(String email, String manualKey) {
        String uri = "otpauth://totp/" + encode(ISSUER) + ":" + encode(email)
                + "?secret=" + manualKey + "&issuer=" + encode(ISSUER) + "&algorithm=SHA1&digits=6&period=30";
        try {
            var bits = new QRCodeWriter().encode(uri, BarcodeFormat.QR_CODE, 320, 320);
            var image = new BufferedImage(bits.getWidth(), bits.getHeight(), BufferedImage.TYPE_INT_RGB);
            for (int y = 0; y < bits.getHeight(); y++) {
                for (int x = 0; x < bits.getWidth(); x++) {
                    image.setRGB(x, y, bits.get(x, y) ? 0 : 0xffffff);
                }
            }
            var bytes = new ByteArrayOutputStream();
            ImageIO.write(image, "png", bytes);
            return "data:image/png;base64," + Base64.getEncoder().encodeToString(bytes.toByteArray());
        } catch (IOException | WriterException ex) {
            throw new IllegalStateException("Could not generate the setup QR.", ex);
        }
    }

    public byte[] encrypt(long accountId, byte[] seed) {
        byte[] nonce = new byte[NONCE_BYTES];
        random.nextBytes(nonce);
        byte[] encrypted = crypt(Cipher.ENCRYPT_MODE, accountId, nonce, seed);
        return ByteBuffer.allocate(nonce.length + encrypted.length).put(nonce).put(encrypted).array();
    }

    public byte[] decrypt(long accountId, byte[] stored) {
        ByteBuffer buffer = ByteBuffer.wrap(stored);
        byte[] nonce = new byte[NONCE_BYTES];
        buffer.get(nonce);
        byte[] encrypted = new byte[buffer.remaining()];
        buffer.get(encrypted);
        return crypt(Cipher.DECRYPT_MODE, accountId, nonce, encrypted);
    }

    /** Returns the accepted time step, or null. The caller stores it under an account lock. */
    public Long step(byte[] seed, String code, Long lastStep, Instant now) {
        if (code == null || !code.matches("[0-9]{6}")) return null;
        long current = now.getEpochSecond() / STEP_SECONDS;
        var key = new SecretKeySpec(seed, "HmacSHA1");
        try {
            for (long candidate : new long[] {current, current - 1, current + 1}) {
                if (lastStep != null && candidate <= lastStep) continue;
                String expected = totp.generateOneTimePasswordString(
                        key, Instant.ofEpochSecond(candidate * STEP_SECONDS), Locale.ROOT);
                if (MessageDigest.isEqual(expected.getBytes(StandardCharsets.US_ASCII), code.getBytes(StandardCharsets.US_ASCII))) {
                    return candidate;
                }
            }
            return null;
        } catch (InvalidKeyException ex) {
            throw new IllegalStateException("Could not use the MFA seed.", ex);
        }
    }

    public String newRecoveryCode() {
        byte[] bytes = new byte[16];
        random.nextBytes(bytes);
        return HexFormat.of().withUpperCase().formatHex(bytes).replaceAll("(.{8})(?=.)", "$1-");
    }

    public byte[] recoveryDigest(String code) {
        if (code == null) return null;
        String value = code.strip().replace("-", "").toUpperCase(Locale.ROOT);
        return value.matches("[0-9A-F]{32}") ? DigestUtils.sha256(value) : null;
    }

    public byte[] resetDigest(String code) {
        String value = code.strip().toUpperCase(Locale.ROOT);
        return value.matches("[0-9A-F]{48}") ? DigestUtils.sha256(value) : null;
    }

    private byte[] crypt(int mode, long accountId, byte[] nonce, byte[] bytes) {
        if (!available()) throw new InvalidRequestException("Chưa cấu hình khóa bảo vệ xác thực hai lớp trên máy chủ.");
        try {
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(mode, storageKey, new GCMParameterSpec(128, nonce));
            cipher.updateAAD(ByteBuffer.allocate(Long.BYTES).putLong(accountId).array());
            return cipher.doFinal(bytes);
        } catch (GeneralSecurityException ex) {
            throw new IllegalStateException("Could not read or protect the MFA seed.", ex);
        }
    }

    private static String encode(String value) {
        return URLEncoder.encode(value, StandardCharsets.UTF_8).replace("+", "%20");
    }
}
