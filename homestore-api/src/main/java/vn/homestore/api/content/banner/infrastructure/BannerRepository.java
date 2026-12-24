package vn.homestore.api.content.banner.infrastructure;

import org.springframework.data.domain.Limit;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import vn.homestore.api.content.banner.domain.Banner;

import java.time.LocalDate;
import java.util.List;

public interface BannerRepository extends JpaRepository<Banner, Long> {

    List<Banner> findAllByOrderByStartsOnDescIdDesc();

    @Query("""
            SELECT b FROM Banner b
            WHERE b.startsOn <= :today AND (b.endsOn IS NULL OR b.endsOn >= :today)
            ORDER BY b.startsOn DESC, b.id DESC
            """)
    List<Banner> findShowing(LocalDate today, Limit limit);
}
