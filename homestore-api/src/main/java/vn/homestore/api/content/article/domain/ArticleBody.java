package vn.homestore.api.content.article.domain;

import java.util.List;
import java.util.regex.Pattern;

/**
 * An article is plain text. A picture stands on a line of its own, written the Markdown way:
 * {@code ![caption](/media/....jpg)}. The web reads the same form in {@code features/articles/model/article.ts}.
 */
public final class ArticleBody {

    private static final Pattern PICTURE =
            Pattern.compile("(?m)^!\\[[^\\]\\n]*]\\((/media/[0-9a-f]{32}-1200\\.jpg)\\)[ \\t\\r]*$");

    private ArticleBody() {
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
