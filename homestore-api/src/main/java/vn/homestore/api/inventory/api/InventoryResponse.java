package vn.homestore.api.inventory.api;

import vn.homestore.api.inventory.domain.InventoryItem;
import vn.homestore.api.inventory.domain.InventoryStatus;

import java.time.LocalDateTime;

public record InventoryResponse(
        Long id,
        Long variantId,
        String sku,
        Integer quantityOnHand,
        Integer reservedQuantity,
        Integer availableQuantity,
        Integer lowStockThreshold,
        boolean allowBackorder,
        InventoryStatus status,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
    public static InventoryResponse from(InventoryItem item) {
        return new InventoryResponse(
                item.getId(),
                item.getVariantId(),
                item.getSku(),
                item.getQuantityOnHand(),
                item.getReservedQuantity(),
                item.getAvailableQuantity(),
                item.getLowStockThreshold(),
                item.isAllowBackorder(),
                item.getStatus(),
                item.getCreatedAt(),
                item.getUpdatedAt()
        );
    }
}
