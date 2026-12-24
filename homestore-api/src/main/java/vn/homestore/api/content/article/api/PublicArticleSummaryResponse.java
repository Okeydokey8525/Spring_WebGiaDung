package vn.homestore.api.content.article.api;

import java.time.LocalDate;
import java.util.List;

public record PublicArticleSummaryResponse(
        String title,
        String slug,
        String summary,
        String coverImageUrl,
        List<String> tags,
        LocalDate publishedOn
) {
}
