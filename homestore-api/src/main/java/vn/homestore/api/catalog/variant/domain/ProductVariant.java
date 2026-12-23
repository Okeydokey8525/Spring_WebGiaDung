package vn.homestore.api.catalog.variant.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "product_variants")
public class ProductVariant {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "product_id", nullable = false)
    private Long productId;

    @Column(nullable = false, length = 80, unique = true)
    private String sku;

    @Column(length = 100)
    private String barcode;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(nullable = false, precision = 19, scale = 2)
    private BigDecimal price;

    @Column(name = "compare_at_price", precision = 19, scale = 2)
    private BigDecimal compareAtPrice;

    @Column(name = "cost_price", precision = 19, scale = 2)
    private BigDecimal costPrice;

    @Column(nullable = false, length = 3)
    private String currency;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private VariantStatus status;

    @Column(name = "sort_order", nullable = false)
    private Integer sortOrder;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @Column(name = "archived_at")
    private LocalDateTime archivedAt;

    protected ProductVariant() {
    }

    public ProductVariant(
            Long productId,
            String sku,
            String barcode,
            String title,
            BigDecimal price,
            BigDecimal compareAtPrice,
            BigDecimal costPrice,
            String currency,
            VariantStatus status,
            Integer sortOrder
    ) {
        this.productId = productId;
        this.sku = sku;
        this.barcode = barcode;
        this.title = title;
        this.price = price != null ? price : BigDecimal.ZERO;
        this.compareAtPrice = compareAtPrice;
        this.costPrice = costPrice;
        this.currency = currency != null && !currency.isBlank() ? currency : "VND";
        this.status = status != null ? status : VariantStatus.ACTIVE;
        this.sortOrder = sortOrder != null ? sortOrder : 0;
        this.createdAt = LocalDateTime.now();
        this.updatedAt = this.createdAt;
        syncArchivedAt();
    }

    public void update(
            String sku,
            String barcode,
            String title,
            BigDecimal price,
            BigDecimal compareAtPrice,
            BigDecimal costPrice,
            String currency,
            VariantStatus status,
            Integer sortOrder
    ) {
        this.sku = sku;
        this.barcode = barcode;
        this.title = title;
        if (price != null) {
            this.price = price;
        }
        this.compareAtPrice = compareAtPrice;
        this.costPrice = costPrice;
        if (currency != null && !currency.isBlank()) {
            this.currency = currency;
        }
        this.status = status != null ? status : this.status;
        syncArchivedAt();
        this.sortOrder = sortOrder != null ? sortOrder : this.sortOrder;
        this.updatedAt = LocalDateTime.now();
    }

    /** The database rejects a row whose status and archived_at disagree. */
    private void syncArchivedAt() {
        if (status != VariantStatus.ARCHIVED) {
            archivedAt = null;
        } else if (archivedAt == null) {
            archivedAt = LocalDateTime.now();
        }
    }

    public void archive() {
        if (this.status != VariantStatus.ARCHIVED) {
            this.status = VariantStatus.ARCHIVED;
            this.archivedAt = LocalDateTime.now();
            this.updatedAt = LocalDateTime.now();
        }
    }

    public Long getId() {
        return id;
    }

    public Long getProductId() {
        return productId;
    }

    public String getSku() {
        return sku;
    }

    public String getBarcode() {
        return barcode;
    }

    public String getTitle() {
        return title;
    }

    public BigDecimal getPrice() {
        return price;
    }

    public BigDecimal getCompareAtPrice() {
        return compareAtPrice;
    }

    public BigDecimal getCostPrice() {
        return costPrice;
    }

    public String getCurrency() {
        return currency;
    }

    public VariantStatus getStatus() {
        return status;
    }

    public Integer getSortOrder() {
        return sortOrder;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public LocalDateTime getArchivedAt() {
        return archivedAt;
    }
}
