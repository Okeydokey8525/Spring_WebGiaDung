package vn.homestore.api.catalog.product.api;

import vn.homestore.api.catalog.brand.domain.Brand;
import vn.homestore.api.catalog.category.domain.Category;
import vn.homestore.api.catalog.product.domain.Product;

import java.util.List;

public record PublicProductDetailResponse(
        Long id,
        PublicCategoryResponse category,
        PublicBrandResponse brand,
        String name,
        String slug,
        String shortDescription,
        String description,
        String seoTitle,
        String seoDescription,
        List<PublicProductAttributeResponse> attributes,
        List<PublicMediaResponse> media,
        List<PublicProductVariantResponse> variants,
        PublicProductPriceRangeResponse priceRange,
        boolean inStock,
        Integer weightGrams,
        Integer lengthCm,
        Integer widthCm,
        Integer heightCm
) {

    public static PublicProductDetailResponse from(
            Product product,
            Category category,
            Brand brand,
            List<PublicProductAttributeResponse> attributes,
            List<PublicMediaResponse> media,
            List<PublicProductVariantResponse> variants,
            PublicProductPriceRangeResponse priceRange,
            boolean inStock
    ) {
        PublicCategoryResponse categoryResponse = category != null 
                ? new PublicCategoryResponse(category.getId(), category.getName(), category.getSlug()) 
                : null;
                
        PublicBrandResponse brandResponse = brand != null 
                ? new PublicBrandResponse(brand.getId(), brand.getName(), brand.getSlug()) 
                : null;

        return new PublicProductDetailResponse(
                product.getId(),
                categoryResponse,
                brandResponse,
                product.getName(),
                product.getSlug(),
                product.getShortDescription(),
                product.getDescription(),
                product.getSeoTitle(),
                product.getSeoDescription(),
                attributes != null ? attributes : List.of(),
                media != null ? media : List.of(),
                variants != null ? variants : List.of(),
                priceRange,
                inStock,
                product.getWeightGrams(),
                product.getLengthCm(),
                product.getWidthCm(),
                product.getHeightCm()
        );
    }
}
