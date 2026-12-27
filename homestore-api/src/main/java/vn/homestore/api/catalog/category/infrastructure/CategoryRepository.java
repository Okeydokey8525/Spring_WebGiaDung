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

    interface GoodsPicture {
        Long getCategoryId();
        String getUrl();
    }

    /** The cover picture of the newest product on sale in each category. */
    @Query(nativeQuery = true, value = """
            SELECT category_id AS categoryId, url AS url
            FROM (SELECT p.category_id, m.url, ROW_NUMBER() OVER (
                      PARTITION BY p.category_id
                      ORDER BY p.created_at DESC, p.id DESC, m.is_primary DESC, m.sort_order, m.id) AS position
                  FROM dbo.products p
                  JOIN dbo.product_media m ON m.product_id = p.id AND m.media_type = 'IMAGE'
                  WHERE p.status = 'ACTIVE') newest
            WHERE position = 1""")
    List<GoodsPicture> findNewestGoodsPictures();
}
