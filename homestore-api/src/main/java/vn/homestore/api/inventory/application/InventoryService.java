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
import vn.homestore.api.shop.infrastructure.ShopChangeLog;

import java.util.List;

@Service
@Transactional
public class InventoryService {

    private final InventoryRepository inventoryRepository;
    private final ProductVariantRepository productVariantRepository;
    private final EntityManager entityManager;
    private final ShopChangeLog changeLog;

    public InventoryService(
            InventoryRepository inventoryRepository,
            ProductVariantRepository productVariantRepository,
            EntityManager entityManager,
            ShopChangeLog changeLog
    ) {
        this.inventoryRepository = inventoryRepository;
        this.productVariantRepository = productVariantRepository;
        this.entityManager = entityManager;
        this.changeLog = changeLog;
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

    /** The same as {@link #updateInventory}, for a person typing a new number: the change goes to the log. */
    public InventoryResponse updateByHand(Long variantId, UpdateInventoryRequest request) {
        int before = lockInventoryItem(variantId).getQuantityOnHand();
        InventoryResponse after = updateInventory(variantId, request);
        changeLog.stockChanged(variantId, before, after.quantityOnHand());
        return after;
    }

    public InventoryResponse adjustByHand(Long variantId, AdjustStockRequest request) {
        InventoryResponse after = adjustStock(variantId, request);
        changeLog.stockChanged(variantId, after.quantityOnHand() - request.delta(), after.quantityOnHand());
        return after;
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

    /** Makes other buyers of this variant wait until the running transaction ends. */
    public void lockStock(Long variantId) {
        lockInventoryItem(variantId);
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
                .orElseThrow(() -> new ResourceNotFoundException("Món này không còn bán."));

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
