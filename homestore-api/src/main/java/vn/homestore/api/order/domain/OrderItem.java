package vn.homestore.api.order.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "order_items")
public class OrderItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "order_id", nullable = false)
    private Long orderId;

    @Column(name = "variant_id", nullable = false)
    private Long variantId;

    @Column(name = "product_id", nullable = false)
    private Long productId;

    @Column(name = "product_name", nullable = false, length = 255)
    private String productName;

    @Column(name = "product_slug", nullable = false, length = 255)
    private String productSlug;

    @Column(name = "variant_title", nullable = false, length = 255)
    private String variantTitle;

    @Column(nullable = false, length = 100)
    private String sku;

    @Column(name = "thumbnail_url", length = 2048)
    private String thumbnailUrl;

    @Column(name = "unit_price", nullable = false, precision = 19, scale = 2)
    private BigDecimal unitPrice;

    @Column(nullable = false)
    private Integer quantity;

    @Column(name = "line_total", nullable = false, precision = 19, scale = 2)
    private BigDecimal lineTotal;

    @Column(name = "attributes_json", columnDefinition = "NVARCHAR(MAX)")
    private String attributesJson;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    protected OrderItem() {
    }

    public OrderItem(
            Long orderId,
            Long variantId,
            Long productId,
            String productName,
            String productSlug,
            String variantTitle,
            String sku,
            String thumbnailUrl,
            BigDecimal unitPrice,
            Integer quantity,
            BigDecimal lineTotal,
            String attributesJson
    ) {
        this.orderId = orderId;
        this.variantId = variantId;
        this.productId = productId;
        this.productName = productName;
        this.productSlug = productSlug;
        this.variantTitle = variantTitle;
        this.sku = sku;
        this.thumbnailUrl = thumbnailUrl;
        this.unitPrice = unitPrice != null ? unitPrice : BigDecimal.ZERO;
        this.quantity = quantity != null ? quantity : 1;
        this.lineTotal = lineTotal != null ? lineTotal : BigDecimal.ZERO;
        this.attributesJson = attributesJson;
        this.createdAt = LocalDateTime.now();
    }

    public Long getId() {
        return id;
    }

    public Long getOrderId() {
        return orderId;
    }

    public Long getVariantId() {
        return variantId;
    }

    public Long getProductId() {
        return productId;
    }

    public String getProductName() {
        return productName;
    }

    public String getProductSlug() {
        return productSlug;
    }

    public String getVariantTitle() {
        return variantTitle;
    }

    public String getSku() {
        return sku;
    }

    public String getThumbnailUrl() {
        return thumbnailUrl;
    }

    public BigDecimal getUnitPrice() {
        return unitPrice;
    }

    public Integer getQuantity() {
        return quantity;
    }

    public BigDecimal getLineTotal() {
        return lineTotal;
    }

    public String getAttributesJson() {
        return attributesJson;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}
