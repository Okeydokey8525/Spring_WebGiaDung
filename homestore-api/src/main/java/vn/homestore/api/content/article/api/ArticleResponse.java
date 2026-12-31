package vn.homestore.api.content.article.api;

import vn.homestore.api.content.article.domain.ArticleTopic;

import java.time.LocalDate;
import java.util.List;

/** @param isWaiting true until the day it is published */
public record ArticleResponse(
        Long id,
        String title,
        String slug,
        String body,
        ArticleTopic topic,
        String coverImageUrl,
        List<String> tags,
        LocalDate publishedOn,
        List<Long> productIds,
        boolean isWaiting,
        boolean hidden
) {
}
