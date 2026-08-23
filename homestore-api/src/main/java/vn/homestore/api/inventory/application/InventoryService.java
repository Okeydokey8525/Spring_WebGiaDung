package vn.homestore.api.inventory.application;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.homestore.api.catalog.variant.domain.ProductVariant;
import vn.homestore.api.catalog.variant.infrastructure.ProductVariantRepository;
import vn.homestore.api.common.error.ResourceNotFoundException;
import vn.homestore.api.inventory.api.AdjustStockRequest;
import vn.homestore.api.inventory.api.InventoryResponse;
import vn.homestore.api.inventory.api.UpdateInventoryRequest;
import vn.homestore.api.inventory.domain.InventoryItem;
import vn.homestore.api.inventory.infrastructure.InventoryRepository;

import java.util.List;

@Service
@Transactional
public class InventoryService {

    private final InventoryRepository inventoryRepository;
    private final ProductVariantRepository productVariantRepository;

    public InventoryService(
            InventoryRepository inventoryRepository,
            ProductVariantRepository productVariantRepository
    ) {
        this.inventoryRepository = inventoryRepository;
        this.productVariantRepository = productVariantRepository;
    }

    public InventoryResponse getInventoryByVariantId(Long variantId) {
        InventoryItem item = getOrCreateInventoryItem(variantId);
        return InventoryResponse.from(item);
    }

    public InventoryResponse updateInventory(Long variantId, UpdateInventoryRequest request) {
        InventoryItem item = getOrCreateInventoryItem(variantId);
        item.update(
                request.quantityOnHand(),
                request.lowStockThreshold(),
                Boolean.TRUE.equals(request.allowBackorder())
        );
        return InventoryResponse.from(inventoryRepository.save(item));
    }

    public InventoryResponse adjustStock(Long variantId, AdjustStockRequest request) {
        InventoryItem item = getOrCreateInventoryItem(variantId);
        item.adjustOnHand(request.delta());
        return InventoryResponse.from(inventoryRepository.save(item));
    }

    public InventoryResponse reserveStock(Long variantId, int quantity) {
        InventoryItem item = getOrCreateInventoryItem(variantId);
        item.reserve(quantity);
        return InventoryResponse.from(inventoryRepository.save(item));
    }

    public InventoryResponse releaseStock(Long variantId, int quantity) {
        InventoryItem item = getOrCreateInventoryItem(variantId);
        item.release(quantity);
        return InventoryResponse.from(inventoryRepository.save(item));
    }

    public InventoryResponse deductStock(Long variantId, int quantity) {
        InventoryItem item = getOrCreateInventoryItem(variantId);
        item.deduct(quantity);
        return InventoryResponse.from(inventoryRepository.save(item));
    }

    @Transactional(readOnly = true)
    public List<InventoryResponse> listLowStockItems() {
        return inventoryRepository.findLowStockItems().stream()
                .map(InventoryResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<InventoryResponse> listAll() {
        return inventoryRepository.findAll().stream()
                .map(InventoryResponse::from)
                .toList();
    }

    private InventoryItem getOrCreateInventoryItem(Long variantId) {
        ProductVariant variant = productVariantRepository.findById(variantId)
                .orElseThrow(() -> new ResourceNotFoundException("Product variant not found"));

        return inventoryRepository.findByVariantId(variantId)
                .orElseGet(() -> inventoryRepository.save(new InventoryItem(
                        variant.getId(),
                        variant.getSku(),
                        0,
                        5,
                        false
                )));
    }
}
