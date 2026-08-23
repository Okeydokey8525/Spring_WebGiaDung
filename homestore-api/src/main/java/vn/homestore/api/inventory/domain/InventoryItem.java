package vn.homestore.api.inventory.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import vn.homestore.api.common.error.InvalidRequestException;

import java.time.LocalDateTime;

@Entity
@Table(name = "inventory_items")
public class InventoryItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "variant_id", nullable = false, unique = true)
    private Long variantId;

    @Column(nullable = false, length = 80, unique = true)
    private String sku;

    @Column(name = "quantity_on_hand", nullable = false)
    private Integer quantityOnHand;

    @Column(name = "reserved_quantity", nullable = false)
    private Integer reservedQuantity;

    @Column(name = "low_stock_threshold", nullable = false)
    private Integer lowStockThreshold;

    @Column(name = "allow_backorder", nullable = false)
    private boolean allowBackorder;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    protected InventoryItem() {
    }

    public InventoryItem(Long variantId, String sku, Integer quantityOnHand, Integer lowStockThreshold, boolean allowBackorder) {
        this.variantId = variantId;
        this.sku = sku;
        this.quantityOnHand = quantityOnHand != null ? Math.max(0, quantityOnHand) : 0;
        this.reservedQuantity = 0;
        this.lowStockThreshold = lowStockThreshold != null ? Math.max(0, lowStockThreshold) : 5;
        this.allowBackorder = allowBackorder;
        this.createdAt = LocalDateTime.now();
        this.updatedAt = this.createdAt;
    }

    public int getAvailableQuantity() {
        return quantityOnHand - reservedQuantity;
    }

    public InventoryStatus getStatus() {
        int available = getAvailableQuantity();
        if (available <= 0 && !allowBackorder) {
            return InventoryStatus.OUT_OF_STOCK;
        }
        if (available <= lowStockThreshold) {
            return InventoryStatus.LOW_STOCK;
        }
        return InventoryStatus.IN_STOCK;
    }

    public void reserve(int quantity) {
        if (quantity <= 0) {
            throw new InvalidRequestException("Reservation quantity must be positive");
        }
        int available = getAvailableQuantity();
        if (available < quantity && !allowBackorder) {
            throw new InvalidRequestException("Insufficient available stock to reserve (Available: " + available + ", Requested: " + quantity + ")");
        }
        this.reservedQuantity += quantity;
        this.updatedAt = LocalDateTime.now();
    }

    public void release(int quantity) {
        if (quantity <= 0) {
            throw new InvalidRequestException("Release quantity must be positive");
        }
        this.reservedQuantity = Math.max(0, this.reservedQuantity - quantity);
        this.updatedAt = LocalDateTime.now();
    }

    public void deduct(int quantity) {
        if (quantity <= 0) {
            throw new InvalidRequestException("Deduct quantity must be positive");
        }
        if (this.quantityOnHand < quantity && !allowBackorder) {
            throw new InvalidRequestException("Insufficient on-hand stock to deduct");
        }
        this.quantityOnHand = Math.max(0, this.quantityOnHand - quantity);
        this.reservedQuantity = Math.max(0, this.reservedQuantity - quantity);
        this.updatedAt = LocalDateTime.now();
    }

    public void adjustOnHand(int delta) {
        int newQuantity = this.quantityOnHand + delta;
        if (newQuantity < 0) {
            throw new InvalidRequestException("Stock quantity on hand cannot become negative");
        }
        if (newQuantity < this.reservedQuantity && !allowBackorder) {
            throw new InvalidRequestException("Stock quantity on hand cannot be less than reserved quantity");
        }
        this.quantityOnHand = newQuantity;
        this.updatedAt = LocalDateTime.now();
    }

    public void update(int quantityOnHand, int lowStockThreshold, boolean allowBackorder) {
        if (quantityOnHand < 0) {
            throw new InvalidRequestException("Quantity on hand cannot be negative");
        }
        if (lowStockThreshold < 0) {
            throw new InvalidRequestException("Low stock threshold cannot be negative");
        }
        if (quantityOnHand < this.reservedQuantity && !allowBackorder) {
            throw new InvalidRequestException("Quantity on hand cannot be less than current reserved quantity (" + this.reservedQuantity + ")");
        }
        this.quantityOnHand = quantityOnHand;
        this.lowStockThreshold = lowStockThreshold;
        this.allowBackorder = allowBackorder;
        this.updatedAt = LocalDateTime.now();
    }

    public Long getId() {
        return id;
    }

    public Long getVariantId() {
        return variantId;
    }

    public String getSku() {
        return sku;
    }

    public Integer getQuantityOnHand() {
        return quantityOnHand;
    }

    public Integer getReservedQuantity() {
        return reservedQuantity;
    }

    public Integer getLowStockThreshold() {
        return lowStockThreshold;
    }

    public boolean isAllowBackorder() {
        return allowBackorder;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }
}
