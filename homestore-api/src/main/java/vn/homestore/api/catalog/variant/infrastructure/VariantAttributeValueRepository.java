package vn.homestore.api.catalog.variant.infrastructure;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.homestore.api.catalog.variant.domain.VariantAttributeValue;

import java.util.List;

public interface VariantAttributeValueRepository extends JpaRepository<VariantAttributeValue, Long> {
    List<VariantAttributeValue> findAllByVariantId(Long variantId);
    List<VariantAttributeValue> findAllByVariantIdIn(Iterable<Long> variantIds);
    void deleteAllByVariantId(Long variantId);
    boolean existsByProductAttributeId(Long productAttributeId);
    boolean existsByAttributeValueId(Long attributeValueId);
}
