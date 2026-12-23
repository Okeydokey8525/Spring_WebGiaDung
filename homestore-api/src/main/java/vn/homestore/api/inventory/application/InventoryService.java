package vn.homestore.api.inventory.application;

import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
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
    private final EntityManager entityManager;

    public InventoryService(
            InventoryRepository inventoryRepository,
            ProductVariantRepository productVariantRepository,
            EntityManager entityManager
    ) {
        this.inventoryRepository = inventoryRepository;
        this.productVariantRepository = productVariantRepository;
        this.entityManager = entityManager;
    }

    public InventoryResponse getInventoryByVariantId(Long variantId) {
        InventoryItem item = getOrCreateInventoryItem(variantId);
        return InventoryResponse.from(item);
    }

    public InventoryResponse updateInventory(Long variantId, UpdateInventoryRequest request) {
        InventoryItem item = lockInventoryItem(variantId);
        item.update(
                request.quantityOnHand(),
                request.lowStockThreshold(),
                Boolean.TRUE.equals(request.allowBackorder())
        );
        return InventoryResponse.from(inventoryRepository.save(item));
    }

    public InventoryResponse adjustStock(Long variantId, AdjustStockRequest request) {
        InventoryItem item = lockInventoryItem(variantId);
        item.adjustOnHand(request.delta());
        return InventoryResponse.from(inventoryRepository.save(item));
    }

    public InventoryResponse reserveStock(Long variantId, int quantity) {
        InventoryItem item = lockInventoryItem(variantId);
        item.reserve(quantity);
        return InventoryResponse.from(inventoryRepository.save(item));
    }

    public InventoryResponse releaseStock(Long variantId, int quantity) {
        InventoryItem item = lockInventoryItem(variantId);
        item.release(quantity);
        return InventoryResponse.from(inventoryRepository.save(item));
    }

    public InventoryResponse deductStock(Long variantId, int quantity) {
        InventoryItem item = lockInventoryItem(variantId);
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

    /**
     * Loads the row under a write lock. The refresh is required: the entity may already be in the persistence
     * context (the cart reads it first), and a lock query alone would keep that stale quantity.
     */
    private InventoryItem lockInventoryItem(Long variantId) {
        InventoryItem item = getOrCreateInventoryItem(variantId);
        entityManager.flush();
        entityManager.refresh(item, LockModeType.PESSIMISTIC_WRITE);
        return item;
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
