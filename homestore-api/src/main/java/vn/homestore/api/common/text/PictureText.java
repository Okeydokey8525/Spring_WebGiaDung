package vn.homestore.api.common.text;

import java.util.List;
import java.util.regex.Pattern;

/**
 * Articles and goods descriptions are plain text. A picture stands on a line of its own, written the Markdown way:
 * {@code ![caption](/media/....webp)}. The web reads the same form in {@code features/articles/model/article.ts}.
 */
public final class PictureText {

    private static final Pattern PICTURE =
            Pattern.compile("(?m)^!\\[[^\\]\\n]*]\\((/media/[0-9a-f]{32}-1200\\.(?:webp|jpg))\\)[ \\t\\r]*$");

    private PictureText() {
    }

    /** Addresses of the pictures, in the order they appear. */
    public static List<String> pictures(String body) {
        return PICTURE.matcher(body).results().map(match -> match.group(1)).toList();
    }

    /** What the owner wrote, without the picture lines. */
    public static String text(String body) {
        return PICTURE.matcher(body).replaceAll("");
    }
}
