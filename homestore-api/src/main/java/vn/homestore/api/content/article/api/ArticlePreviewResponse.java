package vn.homestore.api.content.article.api;

import vn.homestore.api.catalog.product.api.PublicProductSummaryResponse;
import vn.homestore.api.content.article.domain.ArticleTopic;

import java.util.List;

/** The topic and hashtags found in the text and the goods customers will see under it. */
public record ArticlePreviewResponse(
        ArticleTopic topic,
        List<String> tags,
        List<PublicProductSummaryResponse> products
) {
}
