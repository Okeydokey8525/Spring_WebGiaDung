package vn.homestore.api.catalog.category.infrastructure;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;
import vn.homestore.api.catalog.category.domain.Category;

import java.util.Optional;
import java.util.List;

@Repository
public interface CategoryRepository extends JpaRepository<Category, Long> {
    Optional<Category> findBySlug(String slug);
    Optional<Category> findBySlugAndActiveTrue(String slug);
    boolean existsBySlug(String slug);
    boolean existsBySlugAndIdNot(String slug, Long id);
    boolean existsByParentId(Long parentId);

    interface ProductCount {
        Long getCategoryId();
        long getTotal();
    }

    @Query("SELECT p.categoryId AS categoryId, COUNT(p) AS total FROM Product p WHERE p.status = ACTIVE GROUP BY p.categoryId")
    List<ProductCount> countActiveProducts();
}
