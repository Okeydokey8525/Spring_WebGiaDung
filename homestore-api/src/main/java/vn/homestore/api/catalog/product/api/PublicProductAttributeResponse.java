package vn.homestore.api.catalog.product.api;

import java.util.List;

public record PublicProductAttributeResponse(
        Long id,
        String name,
        String slug,
        List<PublicProductAttributeValueResponse> values
) {
}
