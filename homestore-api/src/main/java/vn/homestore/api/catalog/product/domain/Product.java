package vn.homestore.api.catalog.product.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.LocalDateTime;

@Entity
@Table(name = "products")
public class Product {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "category_id", nullable = false)
    private Long categoryId;

    @Column(name = "brand_id")
    private Long brandId;

    @Column(nullable = false, length = 200)
    private String name;

    @Column(nullable = false, length = 220, unique = true)
    private String slug;

    @Column(name = "short_description", length = 500)
    private String shortDescription;

    @Column(columnDefinition = "NVARCHAR(MAX)")
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ProductStatus status;

    @Column(name = "seo_title", length = 160)
    private String seoTitle;

    @Column(name = "seo_description", length = 320)
    private String seoDescription;

    @Column(name = "weight_grams")
    private Integer weightGrams;

    @Column(name = "length_cm")
    private Integer lengthCm;

    @Column(name = "width_cm")
    private Integer widthCm;

    @Column(name = "height_cm")
    private Integer heightCm;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @Column(name = "archived_at")
    private LocalDateTime archivedAt;

    protected Product() {
    }

    public Product(Long categoryId, Long brandId, String name, String slug, String shortDescription, String description, ProductStatus status, String seoTitle, String seoDescription) {
        this.categoryId = categoryId;
        this.brandId = brandId;
        this.name = name;
        this.slug = slug;
        this.shortDescription = shortDescription;
        this.description = description;
        this.status = status != null ? status : ProductStatus.DRAFT;
        this.seoTitle = seoTitle;
        this.seoDescription = seoDescription;
        this.createdAt = LocalDateTime.now();
        this.updatedAt = this.createdAt;
        syncArchivedAt();
    }

    public void update(Long categoryId, Long brandId, String name, String slug, String shortDescription, String description, ProductStatus status, String seoTitle, String seoDescription) {
        this.categoryId = categoryId;
        this.brandId = brandId;
        this.name = name;
        this.slug = slug;
        this.shortDescription = shortDescription;
        this.description = description;
        this.status = status;
        syncArchivedAt();
        this.seoTitle = seoTitle;
        this.seoDescription = seoDescription;
        this.updatedAt = LocalDateTime.now();
    }

    public void changeStatus(ProductStatus status) {
        this.status = status;
        syncArchivedAt();
        this.updatedAt = LocalDateTime.now();
    }

    /** Packed size, used to estimate shipping. Any part may be unknown. */
    public void describePackage(Integer weightGrams, Integer lengthCm, Integer widthCm, Integer heightCm) {
        this.weightGrams = weightGrams;
        this.lengthCm = lengthCm;
        this.widthCm = widthCm;
        this.heightCm = heightCm;
        this.updatedAt = LocalDateTime.now();
    }

    /** The database rejects a row whose status and archived_at disagree. */
    private void syncArchivedAt() {
        if (status != ProductStatus.ARCHIVED) {
            archivedAt = null;
        } else if (archivedAt == null) {
            archivedAt = LocalDateTime.now();
        }
    }

    public void archive() {
        if (this.status != ProductStatus.ARCHIVED) {
            this.status = ProductStatus.ARCHIVED;
            this.archivedAt = LocalDateTime.now();
            this.updatedAt = LocalDateTime.now();
        }
    }

    public Long getId() {
        return id;
    }

    public Long getCategoryId() {
        return categoryId;
    }

    public Long getBrandId() {
        return brandId;
    }

    public String getName() {
        return name;
    }

    public String getSlug() {
        return slug;
    }

    public String getShortDescription() {
        return shortDescription;
    }

    public String getDescription() {
        return description;
    }

    public ProductStatus getStatus() {
        return status;
    }

    public String getSeoTitle() {
        return seoTitle;
    }

    public String getSeoDescription() {
        return seoDescription;
    }

    public Integer getWeightGrams() {
        return weightGrams;
    }

    public Integer getLengthCm() {
        return lengthCm;
    }

    public Integer getWidthCm() {
        return widthCm;
    }

    public Integer getHeightCm() {
        return heightCm;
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
