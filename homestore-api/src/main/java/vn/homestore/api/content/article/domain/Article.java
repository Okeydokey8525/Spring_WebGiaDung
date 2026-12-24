package vn.homestore.api.content.article.domain;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import org.hibernate.annotations.BatchSize;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "articles")
public class Article {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 150)
    private String title;

    @Column(nullable = false, updatable = false, length = 180)
    private String slug;

    @Column(nullable = false)
    private String body;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ArticleTopic topic;

    @Column(name = "cover_image_url", length = 500)
    private String coverImageUrl;

    @Column(name = "published_on", nullable = false)
    private LocalDate publishedOn;

    @ElementCollection
    @CollectionTable(name = "article_tags", joinColumns = @JoinColumn(name = "article_id"))
    @OrderColumn(name = "position")
    @Column(name = "name", nullable = false, length = 50)
    @BatchSize(size = 50)
    private List<String> tags = new ArrayList<>();

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    protected Article() {
    }

    /** The web address never changes, so links already shared on Facebook keep working. */
    public Article(String slug) {
        this.slug = slug;
    }

    public void update(
            String title,
            String body,
            ArticleTopic topic,
            String coverImageUrl,
            List<String> tags,
            LocalDate publishedOn
    ) {
        this.title = title;
        this.body = body;
        this.topic = topic;
        this.coverImageUrl = coverImageUrl;
        this.publishedOn = publishedOn;
        this.tags.clear();
        this.tags.addAll(tags);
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
    public String getTitle() { return title; }
    public String getSlug() { return slug; }
    public String getBody() { return body; }
    public ArticleTopic getTopic() { return topic; }
    public String getCoverImageUrl() { return coverImageUrl; }
    public LocalDate getPublishedOn() { return publishedOn; }
    public List<String> getTags() { return List.copyOf(tags); }
}
