package vn.homestore.api.content.banner.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneOffset;

@Entity
@Table(name = "banners")
public class Banner {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 80)
    private String title;

    @Column(name = "wide_image_url", nullable = false, length = 500)
    private String wideImageUrl;

    @Column(name = "phone_image_url", nullable = false, length = 500)
    private String phoneImageUrl;

    @Column(name = "category_id")
    private Long categoryId;

    @Column(name = "product_id")
    private Long productId;

    @Column(name = "opens_discounts", nullable = false)
    private boolean opensDiscounts;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private BannerPlace place;

    @Column(name = "starts_on", nullable = false)
    private LocalDate startsOn;

    @Column(name = "ends_on")
    private LocalDate endsOn;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    /** For JPA, and for a new banner that is filled in with {@link #update}. */
    public Banner() {
    }

    /** With no category, product or discounts chosen the banner opens the list of all goods. */
    public void update(
            String title,
            String wideImageUrl,
            String phoneImageUrl,
            Long categoryId,
            Long productId,
            boolean opensDiscounts,
            BannerPlace place,
            LocalDate startsOn,
            LocalDate endsOn
    ) {
        this.title = title;
        this.wideImageUrl = wideImageUrl;
        this.phoneImageUrl = phoneImageUrl;
        this.categoryId = categoryId;
        this.productId = productId;
        this.opensDiscounts = opensDiscounts;
        this.place = place;
        this.startsOn = startsOn;
        this.endsOn = endsOn;
    }

    /** Both days are included. */
    public BannerStatus statusOn(LocalDate today) {
        if (startsOn.isAfter(today)) {
            return BannerStatus.COMING;
        }
        return endsOn != null && endsOn.isBefore(today) ? BannerStatus.ENDED : BannerStatus.SHOWING;
    }

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now(ZoneOffset.UTC);
        this.updatedAt = this.createdAt;
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = LocalDateTime.now(ZoneOffset.UTC);
    }

    public Long getId() { return id; }
    public String getTitle() { return title; }
    public String getWideImageUrl() { return wideImageUrl; }
    public String getPhoneImageUrl() { return phoneImageUrl; }
    public Long getCategoryId() { return categoryId; }
    public Long getProductId() { return productId; }
    public boolean isOpensDiscounts() { return opensDiscounts; }
    public BannerPlace getPlace() { return place; }
    public LocalDate getStartsOn() { return startsOn; }
    public LocalDate getEndsOn() { return endsOn; }
}
