package vn.homestore.api.catalog.promotion.domain;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.MapKeyColumn;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.HashMap;
import java.util.Map;

/** Lower prices for some goods between two days. The normal price stays on the variant and comes back by itself. */
@Entity
@Table(name = "promotions")
public class Promotion {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 80)
    private String name;

    @Column(name = "starts_on", nullable = false)
    private LocalDate startsOn;

    @Column(name = "ends_on", nullable = false)
    private LocalDate endsOn;

    /** Variant id to its price while the promotion runs. */
    @ElementCollection
    @CollectionTable(name = "promotion_prices", joinColumns = @JoinColumn(name = "promotion_id"))
    @MapKeyColumn(name = "variant_id")
    @Column(name = "price", nullable = false, precision = 19, scale = 2)
    private Map<Long, BigDecimal> prices = new HashMap<>();

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    /** For JPA, and for a new promotion that is filled in with {@link #update}. */
    public Promotion() {
    }

    public void update(String name, LocalDate startsOn, LocalDate endsOn, Map<Long, BigDecimal> prices) {
        this.name = name;
        this.startsOn = startsOn;
        this.endsOn = endsOn;
        this.prices.keySet().retainAll(prices.keySet());
        this.prices.putAll(prices);
    }

    /** Both days are included. */
    public PromotionStatus statusOn(LocalDate today) {
        if (startsOn.isAfter(today)) {
            return PromotionStatus.COMING;
        }
        return endsOn.isBefore(today) ? PromotionStatus.ENDED : PromotionStatus.RUNNING;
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
    public String getName() { return name; }
    public LocalDate getStartsOn() { return startsOn; }
    public LocalDate getEndsOn() { return endsOn; }
    public Map<Long, BigDecimal> getPrices() { return Map.copyOf(prices); }
}
