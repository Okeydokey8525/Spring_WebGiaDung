package vn.homestore.api.catalog.product.application;

import org.springframework.stereotype.Component;
import vn.homestore.api.catalog.product.api.SearchReadingResponse;
import vn.homestore.api.catalog.product.api.SearchReadingResponse.Match;
import vn.homestore.api.catalog.product.infrastructure.ProductSearchRepository;
import vn.homestore.api.catalog.product.infrastructure.ProductSearchRepository.Result;

import java.math.BigDecimal;
import java.util.List;
import java.util.regex.Pattern;

/** Turns what a customer typed into products. When nothing fits, it gives up one demand at a time. */
@Component
public class ProductFinder {
    private static final Pattern SKU = Pattern.compile("(?=.*[A-Za-z])(?=.*[0-9])[A-Za-z0-9][A-Za-z0-9._/\\-]{2,99}");

    /** @param reading null when the customer typed nothing */
    public record Found(Result result, SearchReadingResponse reading) {
    }

    private final ProductSearchRepository repository;

    public ProductFinder(ProductSearchRepository repository) {
        this.repository = repository;
    }

    public Found find(ProductFilter filter, int page, int size) {
        if (filter.query() == null || filter.query().isBlank()) {
            return new Found(repository.search(filter, page, size), null);
        }
        if (SKU.matcher(filter.query().strip()).matches()) {
            Result exactSku = repository.searchSku(filter, page, size);
            if (exactSku.total() > 0) return new Found(exactSku, null);
        }
        ShoppingQuery query = ShoppingQuery.parse(filter.query());
        ProductFilter wanted = new ProductFilter(
                query.words(), filter.categorySlug(), filter.brandSlug(),
                higher(filter.minPrice(), query.minPrice()), lower(filter.maxPrice(), query.maxPrice()),
                filter.inStockOnly() || query.inStockOnly(),
                filter.discountedOnly() || query.discountedOnly(),
                filter.sort() == ProductSort.DEFAULT ? query.sort() : filter.sort(),
                filter.attributeValues(), filter.includeFacets());

        Result result = repository.search(wanted, page, size);
        if (result.total() > 0 || query.words().isBlank()) {
            return found(result, query, query.words(), Match.EXACT);
        }

        List<String> nameWords = repository.findNameWords();
        String corrected = SpellingGuess.correct(query.words(), nameWords);
        ProductFilter respelled = withWords(wanted, corrected);
        if (!corrected.equals(query.words())) {
            result = repository.search(respelled, page, size);
            if (result.total() > 0) {
                return found(result, query, corrected, Match.EXACT);
            }
        }

        if (query.discountedOnly() && !filter.discountedOnly()) {
            respelled = evenAtFullPrice(respelled);
            result = repository.search(respelled, page, size);
            if (result.total() > 0) {
                return found(result, query, corrected, Match.NOT_DISCOUNTED);
            }
        }

        if (query.inStockOnly() && !filter.inStockOnly()) {
            result = repository.search(evenSoldOut(respelled), page, size);
            if (result.total() > 0) {
                return found(result, query, corrected, Match.SOLD_OUT);
            }
        }

        boolean askedForPrice = query.minPrice() != null || query.maxPrice() != null;
        if (askedForPrice) {
            result = repository.search(withPrice(respelled, filter), page, size);
            if (result.total() > 0) {
                return found(result, query, corrected, Match.OTHER_PRICE);
            }
        }
        result = repository.searchSimilar(respelled, page, size);
        if (result.total() == 0 && askedForPrice) {
            result = repository.searchSimilar(withPrice(respelled, filter), page, size);
        }
        return found(result, query, corrected, result.total() > 0 ? Match.SIMILAR : Match.EXACT);
    }

    private static Found found(Result result, ShoppingQuery query, String words, Match match) {
        return new Found(result, new SearchReadingResponse(
                words, query.minPrice(), query.maxPrice(), query.discountedOnly(), match));
    }

    private static ProductFilter withWords(ProductFilter filter, String words) {
        return new ProductFilter(words, filter.categorySlug(), filter.brandSlug(), filter.minPrice(),
                filter.maxPrice(), filter.inStockOnly(), filter.discountedOnly(), filter.sort(),
                filter.attributeValues(), filter.includeFacets());
    }

    private static ProductFilter evenSoldOut(ProductFilter filter) {
        return new ProductFilter(filter.query(), filter.categorySlug(), filter.brandSlug(), filter.minPrice(),
                filter.maxPrice(), false, filter.discountedOnly(), filter.sort(),
                filter.attributeValues(), filter.includeFacets());
    }

    private static ProductFilter evenAtFullPrice(ProductFilter filter) {
        return new ProductFilter(filter.query(), filter.categorySlug(), filter.brandSlug(), filter.minPrice(),
                filter.maxPrice(), filter.inStockOnly(), false, filter.sort(),
                filter.attributeValues(), filter.includeFacets());
    }

    /** Drops the price in the text but keeps the one chosen with the filter buttons. */
    private static ProductFilter withPrice(ProductFilter filter, ProductFilter chosen) {
        return new ProductFilter(filter.query(), filter.categorySlug(), filter.brandSlug(), chosen.minPrice(),
                chosen.maxPrice(), filter.inStockOnly(), filter.discountedOnly(), filter.sort(),
                filter.attributeValues(), filter.includeFacets());
    }

    private static BigDecimal higher(BigDecimal first, BigDecimal second) {
        return first == null ? second : second == null ? first : first.max(second);
    }

    private static BigDecimal lower(BigDecimal first, BigDecimal second) {
        return first == null ? second : second == null ? first : first.min(second);
    }
}
