package vn.homestore.api.content.article.api;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import vn.homestore.api.content.article.application.ArticleService;
import vn.homestore.api.content.article.domain.ArticleTopic;
import vn.homestore.api.common.web.PublicRequestLimits;
import vn.homestore.api.common.web.ViewWindow;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/v1/articles")
public class ArticleController {

    private final ArticleService articleService;
    private final PublicRequestLimits limits;

    public ArticleController(ArticleService articleService, PublicRequestLimits limits) {
        this.articleService = articleService;
        this.limits = limits;
    }

    @GetMapping
    public ArticlePageResponse<PublicArticleSummaryResponse> list(
            @RequestParam(required = false) ArticleTopic topic,
            @RequestParam(required = false) String tag,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size
    ) {
        return articleService.published(topic, tag, q, page, size, LocalDate.now());
    }

    /** One view of an article; answers the same whether the article exists or not. */
    @PostMapping("/{slug}/views")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void countView(@PathVariable String slug, HttpServletRequest request) {
        limits.use("article-view-network", request.getRemoteAddr(), 360);
        if (!request.isUserInRole("ADMIN") && !request.isUserInRole("STAFF")) {
            articleService.countView(slug, ViewWindow.today());
        }
    }

    @GetMapping("/{slug}")
    public PublicArticleResponse read(@PathVariable String slug) {
        return articleService.read(slug, LocalDate.now());
    }
}
