package vn.homestore.api.content.article.api;

import vn.homestore.api.catalog.product.api.PublicProductSummaryResponse;

import java.util.List;

/**
 * @param products goods the text and its hashtags are about, worked out on every visit so sold-out goods drop back
 * @param others   more articles, the ones with the same hashtags first
 */
public record PublicArticleResponse(
        PublicArticleSummaryResponse article,
        String body,
        List<PublicProductSummaryResponse> products,
        List<PublicArticleSummaryResponse> others
) {
}
