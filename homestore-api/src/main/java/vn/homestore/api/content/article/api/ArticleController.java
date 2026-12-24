package vn.homestore.api.content.article.api;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import vn.homestore.api.content.article.application.ArticleService;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/v1/articles")
public class ArticleController {

    private final ArticleService articleService;

    public ArticleController(ArticleService articleService) {
        this.articleService = articleService;
    }

    @GetMapping
    public ArticlePageResponse<PublicArticleSummaryResponse> list(
            @RequestParam(required = false) String tag,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size
    ) {
        return articleService.published(tag, page, size, LocalDate.now());
    }

    @GetMapping("/{slug}")
    public PublicArticleResponse read(@PathVariable String slug) {
        return articleService.read(slug, LocalDate.now());
    }
}
