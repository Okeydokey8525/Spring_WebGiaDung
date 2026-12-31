package vn.homestore.api.catalog.variant.infrastructure;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import vn.homestore.api.catalog.variant.domain.ProductVariant;
import vn.homestore.api.catalog.variant.domain.VariantStatus;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface ProductVariantRepository extends JpaRepository<ProductVariant, Long> {
    boolean existsBySku(String sku);
    boolean existsBySkuAndIdNot(String sku, Long id);
    Optional<ProductVariant> findBySku(String sku);
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select v from ProductVariant v where v.sku = :sku")
    Optional<ProductVariant> lockBySku(String sku);
    Optional<ProductVariant> findByIdAndProductId(Long id, Long productId);
    List<ProductVariant> findAllByProductIdOrderBySortOrderAscIdAsc(Long productId);
    List<ProductVariant> findAllByProductIdInAndStatus(Collection<Long> productIds, VariantStatus status);
    boolean existsByProductId(Long productId);
}
