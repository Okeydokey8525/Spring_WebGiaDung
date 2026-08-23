package vn.homestore.api.catalog.media.domain;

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
@Table(name = "product_media")
public class ProductMedia {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "product_id", nullable = false)
    private Long productId;

    @Column(name = "variant_id")
    private Long variantId;

    @Column(nullable = false, length = 1000)
    private String url;

    @Column(name = "alt_text", length = 255)
    private String altText;

    @Enumerated(EnumType.STRING)
    @Column(name = "media_type", nullable = false, length = 20)
    private MediaType mediaType;

    @Column(name = "is_primary", nullable = false)
    private boolean isPrimary;

    @Column(name = "sort_order", nullable = false)
    private Integer sortOrder;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    protected ProductMedia() {
    }

    public ProductMedia(Long productId, Long variantId, String url, String altText, MediaType mediaType, boolean isPrimary, Integer sortOrder) {
        this.productId = productId;
        this.variantId = variantId;
        this.url = url;
        this.altText = altText;
        this.mediaType = mediaType != null ? mediaType : MediaType.IMAGE;
        this.isPrimary = isPrimary;
        this.sortOrder = sortOrder != null ? sortOrder : 0;
        this.createdAt = LocalDateTime.now();
        this.updatedAt = this.createdAt;
    }

    public void update(Long variantId, String url, String altText, MediaType mediaType, boolean isPrimary, Integer sortOrder) {
        this.variantId = variantId;
        this.url = url;
        this.altText = altText;
        this.mediaType = mediaType != null ? mediaType : this.mediaType;
        this.isPrimary = isPrimary;
        this.sortOrder = sortOrder != null ? sortOrder : this.sortOrder;
        this.updatedAt = LocalDateTime.now();
    }

    public void setPrimary(boolean isPrimary) {
        this.isPrimary = isPrimary;
        this.updatedAt = LocalDateTime.now();
    }

    public Long getId() {
        return id;
    }

    public Long getProductId() {
        return productId;
    }

    public Long getVariantId() {
        return variantId;
    }

    public String getUrl() {
        return url;
    }

    public String getAltText() {
        return altText;
    }

    public MediaType getMediaType() {
        return mediaType;
    }

    public boolean isPrimary() {
        return isPrimary;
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
}
