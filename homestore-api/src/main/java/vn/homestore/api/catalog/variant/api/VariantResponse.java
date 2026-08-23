package vn.homestore.api.catalog.variant.api;

import vn.homestore.api.catalog.variant.domain.ProductVariant;
import vn.homestore.api.catalog.variant.domain.VariantStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record VariantResponse(
        Long id,
        Long productId,
        String sku,
        String barcode,
        String title,
        BigDecimal price,
        BigDecimal compareAtPrice,
        BigDecimal costPrice,
        String currency,
        VariantStatus status,
        Integer sortOrder,
        List<VariantAttributeAssignmentResponse> attributes,
        LocalDateTime createdAt,
        LocalDateTime updatedAt,
        LocalDateTime archivedAt
) {
    public static VariantResponse from(ProductVariant variant, List<VariantAttributeAssignmentResponse> attributes) {
        return new VariantResponse(
                variant.getId(),
                variant.getProductId(),
                variant.getSku(),
                variant.getBarcode(),
                variant.getTitle(),
                variant.getPrice(),
                variant.getCompareAtPrice(),
                variant.getCostPrice(),
                variant.getCurrency(),
                variant.getStatus(),
                variant.getSortOrder(),
                attributes != null ? attributes : List.of(),
                variant.getCreatedAt(),
                variant.getUpdatedAt(),
                variant.getArchivedAt()
        );
    }
}
