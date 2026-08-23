package vn.homestore.api.inventory.infrastructure;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import vn.homestore.api.inventory.domain.InventoryItem;

import java.util.List;
import java.util.Optional;

public interface InventoryRepository extends JpaRepository<InventoryItem, Long> {
    Optional<InventoryItem> findByVariantId(Long variantId);
    Optional<InventoryItem> findBySku(String sku);
    boolean existsByVariantId(Long variantId);
    List<InventoryItem> findAllByVariantIdIn(Iterable<Long> variantIds);

    @Query("SELECT i FROM InventoryItem i WHERE (i.quantityOnHand - i.reservedQuantity) <= i.lowStockThreshold ORDER BY (i.quantityOnHand - i.reservedQuantity) ASC")
    List<InventoryItem> findLowStockItems();
}
