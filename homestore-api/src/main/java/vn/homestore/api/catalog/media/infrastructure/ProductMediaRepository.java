package vn.homestore.api.catalog.media.infrastructure;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.homestore.api.catalog.media.domain.ProductMedia;

import java.util.List;
import java.util.Optional;

public interface ProductMediaRepository extends JpaRepository<ProductMedia, Long> {
    List<ProductMedia> findAllByProductIdOrderByIsPrimaryDescSortOrderAscIdAsc(Long productId);
    Optional<ProductMedia> findByIdAndProductId(Long id, Long productId);
    List<ProductMedia> findAllByProductIdAndVariantIdOrderBySortOrderAscIdAsc(Long productId, Long variantId);
    List<ProductMedia> findAllByProductIdAndIsPrimaryTrue(Long productId);
    List<ProductMedia> findAllByProductIdIn(Iterable<Long> productIds);
    void deleteAllByProductId(Long productId);
}
