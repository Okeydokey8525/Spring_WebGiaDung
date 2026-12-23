package vn.homestore.api.common.text;

import java.util.regex.Pattern;

/** Vietnamese phone numbers in one comparable form: digits only, starting with 0. */
public final class PhoneNumbers {

    private static final Pattern VALID = Pattern.compile("0\\d{9,10}");

    private PhoneNumbers() {
    }

    public static String normalize(String value) {
        if (value == null) {
            return "";
        }
        String digits = value.replaceAll("\\D", "");
        if (digits.startsWith("0084")) {
            return "0" + digits.substring(4);
        }
        if (digits.startsWith("84") && digits.length() >= 11) {
            return "0" + digits.substring(2);
        }
        return digits;
    }

    public static boolean isValid(String normalized) {
        return normalized != null && VALID.matcher(normalized).matches();
    }
}
