package vn.homestore.api.content.article.api;

import vn.homestore.api.content.article.domain.ArticleTopic;

import java.time.LocalDate;
import java.util.List;

public record PublicArticleSummaryResponse(
        String title,
        String slug,
        String summary,
        ArticleTopic topic,
        String coverImageUrl,
        List<String> tags,
        LocalDate publishedOn
) {
}
