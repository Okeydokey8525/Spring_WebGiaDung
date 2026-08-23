package vn.homestore.api.catalog.media.api;

import vn.homestore.api.catalog.media.domain.MediaType;
import vn.homestore.api.catalog.media.domain.ProductMedia;

import java.time.LocalDateTime;

public record ProductMediaResponse(
        Long id,
        Long productId,
        Long variantId,
        String url,
        String altText,
        MediaType mediaType,
        boolean isPrimary,
        Integer sortOrder,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
    public static ProductMediaResponse from(ProductMedia media) {
        return new ProductMediaResponse(
                media.getId(),
                media.getProductId(),
                media.getVariantId(),
                media.getUrl(),
                media.getAltText(),
                media.getMediaType(),
                media.isPrimary(),
                media.getSortOrder(),
                media.getCreatedAt(),
                media.getUpdatedAt()
        );
    }
}
