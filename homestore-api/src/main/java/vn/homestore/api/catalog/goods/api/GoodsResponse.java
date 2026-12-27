package vn.homestore.api.catalog.goods.api;

import java.math.BigDecimal;
import java.util.List;

public record GoodsResponse(
        Long id,
        String slug,
        String name,
        Long categoryId,
        Long brandId,
        String shortDescription,
        String description,
        boolean onSale,
        Integer weightGrams,
        Integer lengthCm,
        Integer widthCm,
        Integer heightCm,
        List<String> images,
        List<Kind> kinds,
        List<GoodsSpec> specs
) {

    public record Kind(
            Long id,
            String title,
            String sku,
            BigDecimal price,
            BigDecimal compareAtPrice,
            int quantity,
            List<String> images
    ) {
    }
}
