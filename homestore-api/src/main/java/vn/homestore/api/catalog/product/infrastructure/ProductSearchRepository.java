package vn.homestore.api.catalog.product.infrastructure;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;
import vn.homestore.api.catalog.product.application.ProductFilter;
import vn.homestore.api.catalog.product.application.ProductSort;
import vn.homestore.api.catalog.product.application.SearchTerm;
import vn.homestore.api.common.text.SearchText;

import java.util.ArrayList;
import java.util.List;
import java.util.function.Function;
import java.util.stream.Collectors;

/** Finds product ids in SQL Server, so filtering, counting and sorting always cover the whole shop. */
@Repository
public class ProductSearchRepository {

    public record Result(List<Long> productIds, long total) {
    }

    /** min_price is the price shown on the product card ("Từ ..."). A variant without a stock row counts as in stock. */
    private static final String FROM_ACTIVE_PRODUCTS = """
            FROM dbo.products p
            JOIN dbo.categories c ON c.id = p.category_id
            LEFT JOIN dbo.categories parent ON parent.id = c.parent_id
            LEFT JOIN dbo.brands b ON b.id = p.brand_id
            OUTER APPLY (
                SELECT NULLIF(MIN(v.price), 0) AS min_price,
                       MAX(CASE WHEN i.id IS NULL OR i.allow_backorder = 1
                                  OR i.quantity_on_hand > i.reserved_quantity THEN 1 ELSE 0 END) AS in_stock
                FROM dbo.product_variants v
                LEFT JOIN dbo.inventory_items i ON i.variant_id = v.id
                WHERE v.product_id = p.id AND v.status = 'ACTIVE'
            ) offer
            """;

    /** The folded columns have no diacritics to compare: the collation ignores them, except that it keeps đ apart from d. */
    private static final String SEARCH_TEXTS = """
            CROSS APPLY (
                SELECT CONCAT(N' ', p.name, N' ') AS name_text,
                       CONCAT(N' ', p.name, N' | ', c.name, N' | ', parent.name, N' | ', b.name, N' | ',
                              p.short_description, N' ') AS all_text
            ) t
            CROSS APPLY (
                SELECT REPLACE(REPLACE(t.name_text COLLATE Latin1_General_100_BIN2, N'đ', N'd'), N'Đ', N'D') AS name_folded,
                       REPLACE(REPLACE(t.all_text COLLATE Latin1_General_100_BIN2, N'đ', N'd'), N'Đ', N'D') AS all_folded
            ) f
            """;

    private static final String SOLD_LAST_30_DAYS = """
            OUTER APPLY (
                SELECT SUM(oi.quantity) AS quantity
                FROM dbo.order_items oi
                JOIN dbo.orders o ON o.id = oi.order_id
                WHERE oi.product_id = p.id AND o.order_status <> 'CANCELLED'
                  AND o.created_at >= DATEADD(DAY, -30, SYSUTCDATETIME())
            ) sold
            """;

    private static final String CHOSEN_CATEGORIES = """
            WITH chosen AS (
                SELECT id FROM dbo.categories WHERE slug = :category AND is_active = 1
                UNION ALL
                SELECT child.id FROM dbo.categories child JOIN chosen ON child.parent_id = chosen.id
                WHERE child.is_active = 1
            )
            """;

    private static final String IN_STOCK_FIRST = "COALESCE(offer.in_stock, 0) DESC, ";
    private static final String NEWEST_FIRST = "p.created_at DESC, p.id DESC";
    private static final String NO_PRICE_LAST = "CASE WHEN offer.min_price IS NULL THEN 1 ELSE 0 END, ";

    private final NamedParameterJdbcTemplate jdbc;

    public ProductSearchRepository(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /**
     * Words typed with diacritics must match them ("chăn" does not find "chân"). If that finds nothing, the search
     * runs again ignoring diacritics, because misplaced tone marks are common.
     */
    public Result search(ProductFilter filter, int page, int size) {
        List<SearchTerm> terms = SearchTerm.parse(filter.query());
        if (terms.isEmpty() && filter.query() != null && !filter.query().isBlank()) {
            return new Result(List.of(), 0);
        }
        Result result = search(filter, terms, false, page, size);
        boolean typedWithAccents = terms.stream().anyMatch(term -> SearchText.hasAccents(term.text()));
        return result.total() == 0 && typedWithAccents ? search(filter, terms, true, page, size) : result;
    }

    private Result search(ProductFilter filter, List<SearchTerm> terms, boolean ignoreAccents, int page, int size) {
        MapSqlParameterSource params = new MapSqlParameterSource();
        List<String> conditions = new ArrayList<>(List.of("p.status = 'ACTIVE'"));
        String with = "";
        String from = FROM_ACTIVE_PRODUCTS;
        String order = "";

        if (!terms.isEmpty()) {
            from += SEARCH_TEXTS;
            List<TermSql> termSql = new ArrayList<>();
            for (SearchTerm term : terms) {
                termSql.add(new TermSql(term, ignoreAccents, params, termSql.size()));
            }
            conditions.add(all(termSql, term -> term.matches("all", term.typed, true)));
            order = "CASE WHEN " + all(termSql, term -> term.matches("name", term.typedWord, false)) + " THEN 0"
                    + " WHEN " + all(termSql, term -> term.matches("name", term.typed, false)) + " THEN 1"
                    + " WHEN " + all(termSql, term -> term.matches("name", term.typed, true)) + " THEN 2 ELSE 3 END, ";
        }
        if (filter.categorySlug() != null) {
            with = CHOSEN_CATEGORIES;
            params.addValue("category", filter.categorySlug());
            conditions.add("p.category_id IN (SELECT id FROM chosen)");
        }
        if (filter.brandSlug() != null) {
            params.addValue("brand", filter.brandSlug());
            conditions.add("b.slug = :brand");
        }
        if (filter.minPrice() != null) {
            params.addValue("minPrice", filter.minPrice());
            conditions.add("offer.min_price >= :minPrice");
        }
        if (filter.maxPrice() != null) {
            params.addValue("maxPrice", filter.maxPrice());
            conditions.add("offer.min_price <= :maxPrice");
        }
        if (filter.inStockOnly()) {
            conditions.add("offer.in_stock = 1");
        }

        String where = " WHERE " + String.join(" AND ", conditions);
        Long total = jdbc.queryForObject(with + "SELECT COUNT(*) " + from + where, params, Long.class);
        if (total == null || total == 0) {
            return new Result(List.of(), 0);
        }

        if (filter.sort() == ProductSort.BEST_SELLING) {
            from += SOLD_LAST_30_DAYS;
        }
        order = switch (filter.sort()) {
            case DEFAULT -> order + IN_STOCK_FIRST;
            case BEST_SELLING -> "COALESCE(sold.quantity, 0) DESC, " + IN_STOCK_FIRST;
            case PRICE_ASC -> NO_PRICE_LAST + "offer.min_price ASC, ";
            case PRICE_DESC -> NO_PRICE_LAST + "offer.min_price DESC, ";
            case NAME_ASC -> "p.name COLLATE Vietnamese_100_CI_AS ASC, ";
        };
        params.addValue("offset", (long) page * size).addValue("size", size);
        List<Long> ids = jdbc.queryForList(
                with + "SELECT p.id " + from + where + " ORDER BY " + order + NEWEST_FIRST
                        + " OFFSET :offset ROWS FETCH NEXT :size ROWS ONLY",
                params, Long.class);
        return new Result(ids, total);
    }

    /**
     * Products to show next to {@code productId}, best first. Same category counts most, then being bought in the same
     * order, a sibling category, shared attribute values and a similar price.
     */
    public List<Long> findRelated(Long productId, int size) {
        String sql = """
                SELECT p.id
                """ + FROM_ACTIVE_PRODUCTS + """
                JOIN dbo.products mine ON mine.id = :productId
                JOIN dbo.categories mine_category ON mine_category.id = mine.category_id
                OUTER APPLY (
                    SELECT NULLIF(MIN(v.price), 0) AS min_price
                    FROM dbo.product_variants v WHERE v.product_id = mine.id AND v.status = 'ACTIVE'
                ) mine_offer
                OUTER APPLY (
                    SELECT COUNT(*) AS total
                    FROM dbo.product_attributes pa
                    JOIN dbo.product_attribute_values pav ON pav.product_attribute_id = pa.id
                    WHERE pa.product_id = p.id AND pav.attribute_value_id IN (
                        SELECT mine_pav.attribute_value_id
                        FROM dbo.product_attributes mine_pa
                        JOIN dbo.product_attribute_values mine_pav ON mine_pav.product_attribute_id = mine_pa.id
                        WHERE mine_pa.product_id = mine.id
                    )
                ) shared_values
                OUTER APPLY (
                    SELECT COUNT(DISTINCT other.order_id) AS total
                    FROM dbo.order_items other
                    JOIN dbo.orders o ON o.id = other.order_id AND o.order_status <> 'CANCELLED'
                    WHERE other.product_id = p.id
                      AND other.order_id IN (SELECT order_id FROM dbo.order_items WHERE product_id = mine.id)
                ) same_orders
                WHERE p.status = 'ACTIVE' AND p.id <> mine.id
                ORDER BY COALESCE(offer.in_stock, 0) DESC,
                    CASE WHEN p.category_id = mine.category_id THEN 40
                         WHEN c.parent_id = mine_category.parent_id THEN 15 ELSE 0 END
                    + 10 * IIF(same_orders.total > 3, 3, same_orders.total)
                    + 5 * IIF(shared_values.total > 3, 3, shared_values.total)
                    + CASE WHEN offer.min_price BETWEEN mine_offer.min_price * 0.7 AND mine_offer.min_price * 1.3
                           THEN 10 ELSE 0 END DESC,
                    p.created_at DESC, p.id DESC
                OFFSET 0 ROWS FETCH NEXT :size ROWS ONLY
                """;
        return jdbc.queryForList(
                sql, new MapSqlParameterSource("productId", productId).addValue("size", size), Long.class);
    }

    private static String all(List<TermSql> terms, Function<TermSql, String> condition) {
        return terms.stream().map(condition).collect(Collectors.joining(" AND "));
    }

    /** SQL conditions for one search term. Typed text is only ever passed as a bound parameter. */
    private static final class TermSql {

        private final boolean ignoreAccents;
        private final String typed;
        private final String typedWord;
        private final List<String> synonyms = new ArrayList<>();

        private TermSql(SearchTerm term, boolean ignoreAccents, MapSqlParameterSource params, int index) {
            this.ignoreAccents = ignoreAccents || !SearchText.hasAccents(term.text());
            String text = this.ignoreAccents ? SearchText.removeAccents(term.text()) : term.text();
            typedWord = "word" + index;
            params.addValue(typedWord, pattern(text, true));
            typed = "typed" + index;
            params.addValue(typed, pattern(text, term.wholeWord()));
            for (String synonym : term.synonyms()) {
                String name = "synonym" + index + "x" + synonyms.size();
                params.addValue(name, pattern(synonym, true));
                synonyms.add(name);
            }
        }

        private String matches(String column, String parameter, boolean withSynonyms) {
            List<String> choices = new ArrayList<>();
            choices.add(ignoreAccents
                    ? "f." + column + "_folded COLLATE Latin1_General_100_CI_AI LIKE :" + parameter
                    : withAccents(column, parameter));
            if (withSynonyms) {
                synonyms.forEach(synonym -> choices.add(withAccents(column, synonym)));
            }
            return "(" + String.join(" OR ", choices) + ")";
        }

        private static String withAccents(String column, String parameter) {
            return "t." + column + "_text COLLATE Vietnamese_100_CI_AS LIKE :" + parameter;
        }

        /** SearchTerm keeps only letters and digits, so there is no LIKE wildcard to escape. */
        private static String pattern(String text, boolean wholeWord) {
            return "%[^0-9a-z]" + text + (wholeWord ? "[^0-9a-z]%" : "%");
        }
    }
}
