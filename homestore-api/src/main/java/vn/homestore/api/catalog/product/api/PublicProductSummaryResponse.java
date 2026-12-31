package vn.homestore.api.catalog.product.api;

import vn.homestore.api.catalog.brand.domain.Brand;
import vn.homestore.api.catalog.category.domain.Category;
import vn.homestore.api.catalog.product.domain.Product;

import java.util.List;

public record PublicProductSummaryResponse(
        Long id,
        PublicCategoryResponse category,
        PublicBrandResponse brand,
        String name,
        String slug,
        String shortDescription,
        PublicMediaResponse thumbnail,
        PublicProductPriceRangeResponse priceRange,
        boolean inStock,
        boolean hasVariants,
        List<Long> matchingVariantIds
) {

    public static PublicProductSummaryResponse from(
            Product product,
            Category category,
            Brand brand,
            PublicMediaResponse thumbnail,
            PublicProductPriceRangeResponse priceRange,
            boolean inStock,
            boolean hasVariants,
            List<Long> matchingVariantIds
    ) {
        PublicCategoryResponse categoryResponse = category != null 
                ? new PublicCategoryResponse(category.getId(), category.getName(), category.getSlug()) 
                : null;
                
        PublicBrandResponse brandResponse = brand != null 
                ? new PublicBrandResponse(brand.getId(), brand.getName(), brand.getSlug()) 
                : null;

        return new PublicProductSummaryResponse(
                product.getId(),
                categoryResponse,
                brandResponse,
                product.getName(),
                product.getSlug(),
                product.getShortDescription(),
                thumbnail,
                priceRange,
                inStock,
                hasVariants,
                matchingVariantIds
        );
    }
}
