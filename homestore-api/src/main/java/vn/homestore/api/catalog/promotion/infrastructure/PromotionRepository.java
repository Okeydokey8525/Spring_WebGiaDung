package vn.homestore.api.catalog.promotion.infrastructure;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import vn.homestore.api.catalog.promotion.domain.Promotion;

import java.time.LocalDate;
import java.util.List;

public interface PromotionRepository extends JpaRepository<Promotion, Long> {

    @EntityGraph(attributePaths = "prices")
    List<Promotion> findAllByOrderByStartsOnDescIdDesc();

    @Query("""
            SELECT p FROM Promotion p WHERE p.startsOn <= :today AND p.endsOn >= :today
            ORDER BY p.endsOn, p.id
            """)
    List<Promotion> findRunning(LocalDate today);
}
