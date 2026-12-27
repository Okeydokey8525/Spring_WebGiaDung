package vn.homestore.api.content.article.api;

import vn.homestore.api.catalog.product.api.PublicProductSummaryResponse;
import vn.homestore.api.content.article.domain.ArticleTopic;

import java.util.List;

/**
 * The first page of the news, put together without the owner. A part without enough articles is empty.
 *
 * @param featured   the large article first
 * @param mostViewed read most in the last month
 * @param latest     newest first, without the featured ones
 * @param totalPages pages of {@code GET /api/v1/articles} with {@link #LATEST_SIZE} articles each
 * @param popular    read most ever, a true ranking: it may repeat articles shown elsewhere
 * @param products   goods the newest articles are about
 */
public record NewsResponse(
        List<HotTopic> hotTopics,
        List<PublicArticleSummaryResponse> featured,
        List<PublicArticleSummaryResponse> mostViewed,
        List<PublicArticleSummaryResponse> latest,
        int totalPages,
        List<PublicArticleSummaryResponse> popular,
        List<PublicProductSummaryResponse> products,
        List<TopicBlock> blocks
) {
    public static final int LATEST_SIZE = 10;

    /** @param imageUrl the picture of an article with this hashtag, null if none has one */
    public record HotTopic(String tag, long articles, String imageUrl) {
    }

    public record TopicBlock(ArticleTopic topic, List<PublicArticleSummaryResponse> articles) {
    }
}
