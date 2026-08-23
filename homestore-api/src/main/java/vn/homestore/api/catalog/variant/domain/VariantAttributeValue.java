package vn.homestore.api.catalog.variant.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.LocalDateTime;

@Entity
@Table(name = "variant_attribute_values")
public class VariantAttributeValue {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "variant_id", nullable = false)
    private Long variantId;

    @Column(name = "product_attribute_id", nullable = false)
    private Long productAttributeId;

    @Column(name = "attribute_value_id", nullable = false)
    private Long attributeValueId;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    protected VariantAttributeValue() {
    }

    public VariantAttributeValue(Long variantId, Long productAttributeId, Long attributeValueId) {
        this.variantId = variantId;
        this.productAttributeId = productAttributeId;
        this.attributeValueId = attributeValueId;
        this.createdAt = LocalDateTime.now();
        this.updatedAt = this.createdAt;
    }

    public Long getId() {
        return id;
    }

    public Long getVariantId() {
        return variantId;
    }

    public Long getProductAttributeId() {
        return productAttributeId;
    }

    public Long getAttributeValueId() {
        return attributeValueId;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }
}
