package vn.homestore.api.content.article.infrastructure;

import org.springframework.data.domain.Limit;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import vn.homestore.api.content.article.domain.Article;
import vn.homestore.api.content.article.domain.ArticleTopic;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface ArticleRepository extends JpaRepository<Article, Long> {

    boolean existsBySlug(String slug);

    Optional<Article> findBySlugAndHiddenFalseAndPublishedOnLessThanEqual(String slug, LocalDate today);

    Page<Article> findAllByOrderByPublishedOnDescIdDesc(Pageable pageable);

    /**
     * @param topic null for every topic
     * @param tag   null for every article
     */
    @Query("""
            SELECT a FROM Article a
            WHERE a.hidden = false AND a.publishedOn <= :today AND (:topic IS NULL OR a.topic = :topic)
                AND (:tag IS NULL OR :tag MEMBER OF a.tags)
            ORDER BY a.publishedOn DESC, a.id DESC
            """)
    Page<Article> findPublished(LocalDate today, ArticleTopic topic, String tag, Pageable pageable);

    /** Articles that share the most hashtags first, then the same topic, then the newest. */
    @Query("""
            SELECT a FROM Article a
            WHERE a.hidden = false AND a.publishedOn <= :today AND a.id <> :id
            ORDER BY (SELECT COUNT(t) FROM Article same JOIN same.tags t WHERE same.id = a.id AND t IN :tags) DESC,
                CASE WHEN a.topic = :topic THEN 0 ELSE 1 END, a.publishedOn DESC, a.id DESC
            """)
    List<Article> findOthers(Long id, Collection<String> tags, ArticleTopic topic, LocalDate today, Limit limit);
}
