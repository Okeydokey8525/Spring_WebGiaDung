package vn.homestore.api.content.article.api;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import vn.homestore.api.content.article.application.NewsService;
import vn.homestore.api.common.web.ViewWindow;

import java.util.List;

/** Not under /articles, where an article may have any name as its address. */
@RestController
@RequestMapping("/api/v1/news")
public class NewsController {

    private final NewsService newsService;

    public NewsController(NewsService newsService) {
        this.newsService = newsService;
    }

    @GetMapping
    public NewsResponse frontPage() {
        return newsService.frontPage(ViewWindow.today());
    }

    @GetMapping("/top")
    public List<PublicArticleSummaryResponse> top(@RequestParam(defaultValue = "week") String period) {
        return newsService.top(ViewWindow.today(), ViewWindow.parse(period));
    }
}
