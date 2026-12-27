package vn.homestore.api.catalog.product.api;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import vn.homestore.api.catalog.product.application.ProductFilter;
import vn.homestore.api.catalog.product.application.ProductSort;
import vn.homestore.api.catalog.product.application.PublicProductService;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/v1/products")
public class ProductController {

    private final PublicProductService publicProductService;

    public ProductController(PublicProductService publicProductService) {
        this.publicProductService = publicProductService;
    }

    @GetMapping
    public PublicProductPageResponse listProducts(
            @RequestParam(name = "q", required = false) String query,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String brand,
            @RequestParam(required = false) BigDecimal minPrice,
            @RequestParam(required = false) BigDecimal maxPrice,
            @RequestParam(defaultValue = "false") boolean inStock,
            @RequestParam(defaultValue = "false") boolean discounted,
            @RequestParam(defaultValue = "default") String sort,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "24") int size
    ) {
        ProductFilter filter = new ProductFilter(
                query, category, brand, minPrice, maxPrice, inStock, discounted, ProductSort.fromKey(sort));
        return publicProductService.listActiveProducts(filter, page, size);
    }

    @GetMapping("/{slug}")
    public PublicProductDetailResponse getProduct(@PathVariable String slug) {
        return publicProductService.getActiveProductBySlug(slug);
    }

    /** Sent by the browser, so search engines reading the page are not counted. The owner checking a page is not either. */
    @PostMapping("/{slug}/views")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void countView(@PathVariable String slug, HttpServletRequest request) {
        if (!request.isUserInRole("ADMIN")) {
            publicProductService.countView(slug, LocalDate.now());
        }
    }

    /** Goods close to the ones this customer looked at. The browser keeps that list; the server does not store it. */
    @GetMapping("/suggestions")
    public List<PublicProductSummaryResponse> suggestProducts(
            @RequestParam List<String> viewed,
            @RequestParam(defaultValue = "4") int size
    ) {
        return publicProductService.suggestProducts(viewed, size);
    }

    @GetMapping("/{slug}/related")
    public List<PublicProductSummaryResponse> listRelatedProducts(
            @PathVariable String slug,
            @RequestParam(defaultValue = "4") int size
    ) {
        return publicProductService.listRelatedProducts(slug, size);
    }
}
