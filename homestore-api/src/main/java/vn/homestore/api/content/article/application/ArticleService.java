package vn.homestore.api.content.article.application;

import org.springframework.data.domain.Limit;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.homestore.api.catalog.category.domain.Category;
import vn.homestore.api.catalog.category.infrastructure.CategoryRepository;
import vn.homestore.api.catalog.media.application.ImageStorage;
import vn.homestore.api.catalog.product.api.PublicProductSummaryResponse;
import vn.homestore.api.catalog.product.application.PublicProductService;
import vn.homestore.api.common.error.InvalidRequestException;
import vn.homestore.api.common.error.ResourceConflictException;
import vn.homestore.api.common.error.ResourceNotFoundException;
import vn.homestore.api.common.text.PictureText;
import vn.homestore.api.common.text.SearchText;
import vn.homestore.api.common.text.SlugNormalizer;
import vn.homestore.api.content.article.api.ArticlePageResponse;
import vn.homestore.api.content.article.api.ArticlePreviewResponse;
import vn.homestore.api.content.article.api.ArticleResponse;
import vn.homestore.api.content.article.api.PreviewArticleRequest;
import vn.homestore.api.content.article.api.PublicArticleResponse;
import vn.homestore.api.content.article.api.PublicArticleSummaryResponse;
import vn.homestore.api.content.article.api.SaveArticleRequest;
import vn.homestore.api.content.article.domain.Article;
import vn.homestore.api.content.article.domain.ArticleTopic;
import vn.homestore.api.content.article.infrastructure.ArticleRankRepository;
import vn.homestore.api.content.article.infrastructure.ArticleRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;
import java.util.stream.Collectors;

/** Days follow the clock of the machine, like banners. */
@Service
@Transactional(readOnly = true)
public class ArticleService {

    private static final int ADMIN_PAGE_SIZE = 20;
    private static final int MAX_PAGE_SIZE = 50;
    private static final int MAX_PRODUCTS = 8;
    private static final int MAX_OTHERS = 3;
    private static final int SUMMARY_LENGTH = 160;
    private static final int MAX_PICTURES = 20;

    private final ArticleRepository articleRepository;
    private final ArticleRankRepository rankRepository;
    private final ArticleReader articleReader;
    private final CategoryRepository categoryRepository;
    private final PublicProductService publicProductService;
    private final ImageStorage imageStorage;

    public ArticleService(
            ArticleRepository articleRepository,
            ArticleRankRepository rankRepository,
            ArticleReader articleReader,
            CategoryRepository categoryRepository,
            PublicProductService publicProductService,
            ImageStorage imageStorage
    ) {
        this.articleRepository = articleRepository;
        this.rankRepository = rankRepository;
        this.articleReader = articleReader;
        this.categoryRepository = categoryRepository;
        this.publicProductService = publicProductService;
        this.imageStorage = imageStorage;
    }

    /** @param query words to look for; topic and tag do not matter then */
    public ArticlePageResponse<PublicArticleSummaryResponse> published(
            ArticleTopic topic, String tag, String query, int page, int size, LocalDate today) {
        if (page < 0 || size <= 0 || size > MAX_PAGE_SIZE) {
            throw new InvalidRequestException("Page must be 0 or more and size between 1 and " + MAX_PAGE_SIZE);
        }
        if (query != null && !query.isBlank()) {
            ArticleRankRepository.Found found = rankRepository.search(query, today, page, size);
            return new ArticlePageResponse<>(summaries(found.ids()), page, found.total(),
                    (int) ((found.total() + size - 1) / size));
        }
        String wanted = tag == null || tag.isBlank() ? null : SearchText.normalize(tag);
        return ArticlePageResponse.from(articleRepository
                .findPublished(today, topic, wanted, PageRequest.of(page, size))
                .map(ArticleService::toSummary));
    }

    public PublicArticleResponse read(String slug, LocalDate today) {
        Article article = articleRepository.findBySlugAndHiddenFalseAndPublishedOnLessThanEqual(slug, today)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy bài này"));
        // An empty list would make "IN ()"; no hashtag is ever blank.
        List<String> tags = article.getTags().isEmpty() ? List.of("") : article.getTags();
        return new PublicArticleResponse(
                toSummary(article), article.getBody(),
                article.getSelectedProductIds() == null
                        ? productsIn(article.getTitle(), PictureText.text(article.getBody()), article.getTags(), MAX_PRODUCTS)
                        : publicProductService.listProducts(article.getSelectedProductIds()),
                articleRepository.findOthers(article.getId(), tags, article.getTopic(), today, Limit.of(MAX_OTHERS))
                        .stream().map(ArticleService::toSummary).toList());
    }

    @Transactional
    public void countView(String slug, LocalDate today) {
        rankRepository.count(slug, today);
    }

    /** In the order of the ids. */
    List<PublicArticleSummaryResponse> summaries(List<Long> ids) {
        Map<Long, Article> articles = articleRepository.findAllById(ids).stream()
                .collect(Collectors.toMap(Article::getId, Function.identity()));
        return ids.stream().map(articles::get).filter(Objects::nonNull).map(ArticleService::toSummary).toList();
    }

    /** Goods the titles and hashtags of these articles are about. */
    List<PublicProductSummaryResponse> productsIn(List<Article> articles, int size) {
        return productsIn(articles.stream().map(Article::getTitle).collect(Collectors.joining(". ")), "",
                articles.stream().flatMap(article -> article.getTags().stream()).distinct().toList(), size);
    }

    public ArticlePageResponse<ArticleResponse> list(int page, LocalDate today) {
        return ArticlePageResponse.from(articleRepository
                .findAllByOrderByPublishedOnDescIdDesc(PageRequest.of(Math.max(0, page), ADMIN_PAGE_SIZE))
                .map(article -> toResponse(article, today)));
    }

    public ArticleResponse get(Long id, LocalDate today) {
        return toResponse(find(id), today);
    }

    public ArticlePreviewResponse preview(PreviewArticleRequest request) {
        String text = PictureText.text(request.body());
        List<String> found = articleReader.read(request.title(), text, null, kindsOnSale()).tags();
        return new ArticlePreviewResponse(articleReader.topicOf(request.title(), text), found,
                productsIn(request.title(), text, request.tags() != null ? request.tags() : found,
                        MAX_PRODUCTS));
    }

    @Transactional
    public ArticleResponse create(SaveArticleRequest request, LocalDate today) {
        String slug = SlugNormalizer.normalize(request.title());
        if (slug.isEmpty()) {
            throw new InvalidRequestException("Tên bài phải có chữ.");
        }
        // Also stops a repeated tap from posting the same article twice.
        if (articleRepository.existsBySlug(slug)) {
            throw new ResourceConflictException("Đã có bài tên này. Đổi tên khác, hoặc mở bài cũ ra sửa.");
        }
        return save(new Article(slug), request, today);
    }

    @Transactional
    public ArticleResponse update(Long id, SaveArticleRequest request, LocalDate today) {
        return save(find(id), request, today);
    }

    @Transactional
    public ArticleResponse updateVisibility(Long id, boolean hidden, LocalDate today) {
        Article article = find(id);
        article.setHidden(hidden);
        return toResponse(article, today);
    }

    @Transactional
    public void delete(Long id) {
        articleRepository.delete(find(id));
    }

    private ArticleResponse save(Article article, SaveArticleRequest request, LocalDate today) {
        List<String> pictures = PictureText.pictures(request.body());
        if (pictures.size() > MAX_PICTURES) {
            throw new InvalidRequestException("Một bài đặt nhiều nhất " + MAX_PICTURES + " ảnh.");
        }
        if (request.coverImageUrl() != null && !imageStorage.holds(request.coverImageUrl())
                || !pictures.stream().allMatch(imageStorage::holds)) {
            throw new InvalidRequestException("Có ảnh chưa tải lên xong. Chọn lại ảnh đó.");
        }
        String text = PictureText.text(request.body());
        List<String> tags = request.tags() != null
                ? request.tags().stream().map(SearchText::normalize).distinct().toList()
                : articleReader.read(request.title(), text, null, kindsOnSale()).tags();
        ArticleTopic topic = request.topic() != null ? request.topic() : articleReader.topicOf(request.title(), text);
        article.update(request.title().strip(), request.body().strip(), topic, request.coverImageUrl(), tags,
                request.publishedOn());
        article.selectProducts(request.productIds());
        if (request.hidden() != null) article.setHidden(request.hidden());
        return toResponse(articleRepository.saveAndFlush(article), today);
    }

    private List<PublicProductSummaryResponse> productsIn(String title, String body, List<String> tags, int size) {
        ArticleReader.Reading reading = articleReader.read(title, body, tags, kindsOnSale());
        return publicProductService.listMentionedProducts(
                reading.kinds(), String.join(" ", title, body, String.join(" ", tags)), size);
    }

    private List<ArticleReader.Kind> kindsOnSale() {
        List<Long> ids = categoryRepository.countActiveProducts().stream()
                .map(CategoryRepository.ProductCount::getCategoryId)
                .toList();
        return categoryRepository.findAllById(ids).stream()
                .filter(Category::isActive)
                .map(category -> new ArticleReader.Kind(category.getId(), category.getName()))
                .toList();
    }

    private Article find(Long id) {
        return articleRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy bài này"));
    }

    private static ArticleResponse toResponse(Article article, LocalDate today) {
        return new ArticleResponse(
                article.getId(), article.getTitle(), article.getSlug(), article.getBody(), article.getTopic(),
                article.getCoverImageUrl(), article.getTags(), article.getPublishedOn(), article.getSelectedProductIds(),
                article.getPublishedOn().isAfter(today), article.isHidden());
    }

    static PublicArticleSummaryResponse toSummary(Article article) {
        return new PublicArticleSummaryResponse(
                article.getTitle(), article.getSlug(), summaryOf(article.getBody()), article.getTopic(),
                article.getCoverImageUrl(), article.getTags(), article.getPublishedOn());
    }

    private static String summaryOf(String body) {
        String text = PictureText.text(body).replaceAll("#[\\p{L}\\p{N}_]+", " ").replaceAll("\\s+", " ").strip();
        if (text.length() <= SUMMARY_LENGTH) {
            return text;
        }
        int end = text.lastIndexOf(' ', SUMMARY_LENGTH);
        return text.substring(0, end > 0 ? end : SUMMARY_LENGTH) + "…";
    }
}
