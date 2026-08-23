package vn.homestore.api.catalog.product.api;

import vn.homestore.api.catalog.media.domain.ProductMedia;

public record PublicMediaResponse(
        Long id,
        Long variantId,
        String url,
        String altText,
        String mediaType,
        boolean isPrimary,
        Integer sortOrder
) {
    public static PublicMediaResponse from(ProductMedia media) {
        if (media == null) {
            return null;
        }
        return new PublicMediaResponse(
                media.getId(),
                media.getVariantId(),
                media.getUrl(),
                media.getAltText(),
                media.getMediaType() != null ? media.getMediaType().name() : "IMAGE",
                media.isPrimary(),
                media.getSortOrder()
        );
    }
}
