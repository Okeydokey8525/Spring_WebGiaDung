package vn.homestore.api.catalog.variant.infrastructure;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.homestore.api.catalog.variant.domain.ProductVariant;

import java.util.List;
import java.util.Optional;

public interface ProductVariantRepository extends JpaRepository<ProductVariant, Long> {
    boolean existsBySku(String sku);
    boolean existsBySkuAndIdNot(String sku, Long id);
    Optional<ProductVariant> findBySku(String sku);
    Optional<ProductVariant> findByIdAndProductId(Long id, Long productId);
    List<ProductVariant> findAllByProductIdOrderBySortOrderAscIdAsc(Long productId);
    boolean existsByProductId(Long productId);
}
