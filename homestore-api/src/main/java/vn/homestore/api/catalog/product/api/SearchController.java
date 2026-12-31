package vn.homestore.api.catalog.product.api;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import vn.homestore.api.catalog.product.infrastructure.SearchMetrics;
import java.util.List;
import org.springframework.web.bind.annotation.RestController;
import vn.homestore.api.catalog.product.application.PublicProductService;

import java.time.LocalDate;

@RestController
public class SearchController {
    private final PublicProductService products;

    private final SearchMetrics metrics;

    public SearchController(PublicProductService products, SearchMetrics metrics) {
        this.products = products;
        this.metrics = metrics;
    }

    @PostMapping("/api/v1/search/events")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void record(@Valid @RequestBody SearchEvent event, HttpServletRequest request) {
        if (!request.isUserInRole("ADMIN") && !request.isUserInRole("STAFF")) {
            var session = request.getSession(false);
            if (session == null) return;
            long minute = System.currentTimeMillis() / 60_000L;
            synchronized (session) {
                Long countedMinute = (Long) session.getAttribute("searchMetricsMinute");
                Integer count = minute == (countedMinute == null ? -1L : countedMinute)
                        ? (Integer) session.getAttribute("searchMetricsCount") : 0;
                if (count != null && count >= 45) return;
                session.setAttribute("searchMetricsCount", count == null ? 1 : count + 1);
                session.setAttribute("searchMetricsMinute", minute);
            }
            metrics.record(event.term(), event.event(), LocalDate.now());
        }
    }

    @GetMapping("/api/v1/admin/sales/search")
    public List<SearchMetrics.Row> report(@RequestParam(defaultValue = "30") @Min(1) @Max(30) int days,
                                          @RequestParam(defaultValue = "false") boolean missesOnly) {
        return metrics.report(days, LocalDate.now(), missesOnly);
    }

    public record SearchEvent(@NotBlank @Size(max = 64) String term, @NotNull SearchMetrics.Event event) {}

    @GetMapping("/api/v1/search/trending")
    public TrendingProductsResponse trending() {
        return products.trending(LocalDate.now());
    }
}
