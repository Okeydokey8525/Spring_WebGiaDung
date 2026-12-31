package vn.homestore.api.content.article.api;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import vn.homestore.api.content.article.application.ArticleService;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/v1/admin/articles")
public class AdminArticleController {

    private final ArticleService articleService;

    public AdminArticleController(ArticleService articleService) {
        this.articleService = articleService;
    }

    @GetMapping
    public ArticlePageResponse<ArticleResponse> list(@RequestParam(defaultValue = "0") int page) {
        return articleService.list(page, LocalDate.now());
    }

    @GetMapping("/{id}")
    public ArticleResponse get(@PathVariable Long id) {
        return articleService.get(id, LocalDate.now());
    }

    /** Saves nothing; the form calls it while the owner is writing. */
    @PostMapping("/preview")
    public ArticlePreviewResponse preview(@Valid @RequestBody PreviewArticleRequest request) {
        return articleService.preview(request);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ArticleResponse create(@Valid @RequestBody SaveArticleRequest request) {
        return articleService.create(request, LocalDate.now());
    }

    @PutMapping("/{id}")
    public ArticleResponse update(@PathVariable Long id, @Valid @RequestBody SaveArticleRequest request) {
        return articleService.update(id, request, LocalDate.now());
    }

    @PutMapping("/{id}/visibility")
    public ArticleResponse updateVisibility(@PathVariable Long id, @Valid @RequestBody Visibility request) {
        return articleService.updateVisibility(id, request.hidden(), LocalDate.now());
    }

    public record Visibility(@NotNull Boolean hidden) {}

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        articleService.delete(id);
    }
}
