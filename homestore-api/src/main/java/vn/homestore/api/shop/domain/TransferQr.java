package vn.homestore.api.shop.domain;

import com.google.zxing.BinaryBitmap;
import com.google.zxing.DecodeHintType;
import com.google.zxing.RGBLuminanceSource;
import com.google.zxing.ReaderException;
import com.google.zxing.common.HybridBinarizer;
import com.google.zxing.qrcode.QRCodeReader;
import vn.homestore.api.common.error.InvalidRequestException;

import java.awt.image.BufferedImage;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;

/** Reads the beneficiary of a reusable VietQR account transfer. Recipient name is checked in the banking app. */
public final class TransferQr {
    private TransferQr() {}

    public static String account(BufferedImage image) {
        int width = image.getWidth(), height = image.getHeight();
        int[] pixels = image.getRGB(0, 0, width, height, null, 0, width);
        var source = new RGBLuminanceSource(width, height, pixels);
        try {
            String text = new QRCodeReader().decode(new BinaryBitmap(new HybridBinarizer(source)),
                    Map.of(DecodeHintType.TRY_HARDER, Boolean.TRUE)).getText();
            Map<String, byte[]> fields = fields(text.getBytes(StandardCharsets.UTF_8));
            Map<String, byte[]> provider = fields(fields.get("38"));
            Map<String, byte[]> beneficiary = fields(provider.get("01"));
            String account = value(beneficiary, "01");
            if (!"11".equals(value(fields, "01")) || fields.containsKey("54")
                    || !"A000000727".equals(value(provider, "00"))
                    || !"QRIBFTTA".equals(value(provider, "02"))
                    || !value(beneficiary, "00").matches("[0-9]{6}")
                    || !account.matches("[0-9A-Za-z]{4,30}")) {
                throw invalid();
            }
            return account;
        } catch (ReaderException ex) {
            throw invalid();
        }
    }

    private static Map<String, byte[]> fields(byte[] bytes) {
        if (bytes == null) throw invalid();
        Map<String, byte[]> result = new HashMap<>();
        for (int start = 0; start < bytes.length;) {
            if (bytes.length - start < 4) throw invalid();
            String key = new String(bytes, start, 2, StandardCharsets.US_ASCII);
            int high = bytes[start + 2] - '0', low = bytes[start + 3] - '0';
            if (!key.matches("[0-9]{2}") || high < 0 || high > 9 || low < 0 || low > 9) throw invalid();
            int valueStart = start + 4;
            int end = valueStart + high * 10 + low;
            if (end > bytes.length || result.putIfAbsent(key, java.util.Arrays.copyOfRange(bytes, valueStart, end)) != null) {
                throw invalid();
            }
            start = end;
        }
        return result;
    }

    private static String value(Map<String, byte[]> fields, String key) {
        var bytes = fields.get(key);
        return bytes == null ? "" : new String(bytes, StandardCharsets.UTF_8);
    }

    private static InvalidRequestException invalid() {
        return new InvalidRequestException("Chọn ảnh VietQR nhận tiền theo số tài khoản, dùng lại được và chưa điền số tiền.");
    }
}
