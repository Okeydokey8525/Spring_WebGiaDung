package vn.homestore.api.content.article.api;

import vn.homestore.api.catalog.product.api.PublicProductSummaryResponse;

import java.util.List;

/** The hashtags found in the text and the goods customers will see under it. */
public record ArticlePreviewResponse(List<String> tags, List<PublicProductSummaryResponse> products) {
}
