package vn.homestore.api.catalog.media.api;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import vn.homestore.api.catalog.media.domain.MediaType;

public record UpdateProductMediaRequest(
        Long variantId,

        @NotBlank(message = "Media URL is required")
        @Size(max = 1000, message = "URL cannot exceed 1000 characters")
        String url,

        @Size(max = 255, message = "Alt text cannot exceed 255 characters")
        String altText,

        MediaType mediaType,

        Boolean isPrimary,

        Integer sortOrder
) {
}
