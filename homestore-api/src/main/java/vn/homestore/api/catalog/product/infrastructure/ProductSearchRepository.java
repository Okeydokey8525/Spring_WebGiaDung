package vn.homestore.api.catalog.product.infrastructure;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;
import vn.homestore.api.catalog.product.api.MerchantProductResponse;
import vn.homestore.api.catalog.product.api.PublicProductPageResponse.FacetValue;
import vn.homestore.api.catalog.product.application.ProductFilter;
import vn.homestore.api.catalog.product.application.ProductSort;
import vn.homestore.api.catalog.product.application.SearchTerm;
import vn.homestore.api.common.text.SearchText;
import vn.homestore.api.common.web.ViewWindow;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

/** Finds product ids in SQL Server, so filtering, counting and sorting always cover the whole shop. */
@Repository
public class ProductSearchRepository {

    public record Result(List<Long> productIds, long total, List<FacetValue> facets,
                         Map<Long, List<Long>> matchingVariants) {
        public Result(List<Long> productIds, long total) {
            this(productIds, total, List.of(), Map.of());
        }
    }

    private static final String CAN_BUY =
            "(i.id IS NULL OR i.allow_backorder = 1 OR i.quantity_on_hand > i.reserved_quantity)";

    private static final String VARIANT_PRICES = """
            FROM dbo.product_variants v
            LEFT JOIN dbo.inventory_items i ON i.variant_id = v.id
            OUTER APPLY (
                SELECT MIN(pp.price) AS price
                FROM dbo.promotion_prices pp JOIN dbo.promotions pr ON pr.id = pp.promotion_id
                WHERE pp.variant_id = v.id AND pp.price < v.price AND pr.starts_on <= :today AND pr.ends_on >= :today
            ) promotion
            CROSS APPLY (
                SELECT COALESCE(promotion.price, v.price) AS price,
                       CASE WHEN promotion.price IS NULL THEN v.compare_at_price ELSE v.price END AS old_price
            ) shown
            """;

    private static final String ATTRIBUTE_VALUES = """
            JOIN dbo.attributes a ON a.id = pa.attribute_id AND a.is_active = 1
            JOIN dbo.product_attribute_values pav ON pav.product_attribute_id = pa.id
            JOIN dbo.attribute_values av ON av.id = pav.attribute_value_id AND av.is_active = 1
            LEFT JOIN dbo.variant_attribute_values own
                ON own.variant_id = v.id AND own.product_attribute_id = pa.id
            """;

    private static final String FACET_VALUES =
            " JOIN dbo.product_attributes pa ON pa.product_id = v.product_id\n" + ATTRIBUTE_VALUES;

    // A product specification applies to every variant unless this attribute distinguishes its variants.
    private static final String VALUE_APPLIES = """
            (own.attribute_value_id = av.id OR (own.variant_id IS NULL AND NOT EXISTS (
                SELECT 1 FROM dbo.variant_attribute_values other
                JOIN dbo.product_variants member ON member.id = other.variant_id
                WHERE other.product_attribute_id = pa.id AND member.status = 'ACTIVE'
            )))
            """;

    /**
     * min_price is the price shown on the product card ("Từ ..."), promotions included; discount is the largest share
     * taken off a variant. Same rule as {@code PriceService}. A variant without a stock row counts as in stock.
     */
    private static final String OFFER_SQL = """
            OUTER APPLY (
                SELECT NULLIF(MIN(shown.price), 0) AS min_price,
                       MAX(CASE WHEN shown.price > 0 AND shown.old_price > shown.price
                                THEN (shown.old_price - shown.price) / shown.old_price ELSE 0 END) AS discount,
                       MAX(CASE WHEN %s THEN 1 ELSE 0 END) AS in_stock%s
                %s
                WHERE v.product_id = p.id AND v.status = 'ACTIVE'%s
            ) offer
            """;
    private static final String OFFER = OFFER_SQL.formatted(CAN_BUY, "", VARIANT_PRICES, "");

    private static final String PRODUCT_TABLES = """
            FROM dbo.products p
            JOIN dbo.categories c ON c.id = p.category_id
            LEFT JOIN dbo.categories parent ON parent.id = c.parent_id
            LEFT JOIN dbo.brands b ON b.id = p.brand_id
            """;
    private static final String FROM_ACTIVE_PRODUCTS = PRODUCT_TABLES + OFFER;

    /** The folded columns have no diacritics to compare: the collation ignores them, except that it keeps đ apart from d. */
    private static final String SEARCH_TEXTS = """
            OUTER APPLY (
                SELECT STRING_AGG(CAST(CONCAT(v.title, N' ', TRANSLATE(v.sku, N'-_./', N'    ')) AS nvarchar(max)), N' | ') AS text
                FROM dbo.product_variants v WHERE v.product_id = p.id AND v.status = 'ACTIVE'
            ) variant_text
            OUTER APPLY (
                SELECT STRING_AGG(CAST(CONCAT(a.name, N' ', av.value) AS nvarchar(max)), N' | ') AS text
                FROM dbo.product_attributes pa
                JOIN dbo.attributes a ON a.id = pa.attribute_id AND a.is_active = 1
                JOIN dbo.product_attribute_values pav ON pav.product_attribute_id = pa.id
                JOIN dbo.attribute_values av ON av.id = pav.attribute_value_id AND av.is_active = 1
                WHERE pa.product_id = p.id
            ) spec_text
            CROSS APPLY (
                SELECT CONCAT(N' ', p.name, N' ') AS name_text,
                       CONCAT(N' ', p.name, N' | ', c.name, N' | ', parent.name, N' | ', b.name, N' | ',
                              p.short_description, N' | ', variant_text.text, N' | ', spec_text.text, N' ') AS all_text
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
        Result result = search(filter, terms, Match.TYPED, page, size);
        boolean typedWithAccents = terms.stream().anyMatch(term -> SearchText.hasAccents(term.text()));
        return result.total() == 0 && typedWithAccents ? search(filter, terms, Match.NO_ACCENTS, page, size) : result;
    }

    /**
     * For a text no product matches completely. Vietnamese names start with what the thing is, so the first word must
     * match; the products that share the most other words come first.
     */
    public Result searchSimilar(ProductFilter filter, int page, int size) {
        List<SearchTerm> terms = SearchTerm.parse(filter.query());
        return terms.size() < 2 ? new Result(List.of(), 0) : search(filter, terms, Match.FIRST_WORD, page, size);
    }

    public Result searchSku(ProductFilter filter, int page, int size) {
        return search(filter, List.of(), Match.SKU, page, size);
    }

    /** Seek by variant id so batches do not need to re-read previous pages. */
    public List<MerchantProductResponse> merchantProducts(long after, int size) {
        return merchantProducts(after, size, false);
    }

    public List<MerchantProductResponse> merchantProducts(long after, int size, boolean includeIncomplete) {
        String sql = """
                SELECT TOP (:size) v.id, v.sku, p.slug,
                    CASE WHEN EXISTS (SELECT 1 FROM dbo.product_variants other
                                        WHERE other.product_id = p.id AND other.status = 'ACTIVE' AND other.id <> v.id)
                         THEN CONCAT(p.name, N' - ', v.title) ELSE p.name END AS title,
                    COALESCE(NULLIF(TRIM(p.short_description), N''), p.description) AS description,
                    picture.url, b.name AS brand, shown.price, v.currency,
                    CAST(CASE WHEN %s THEN 1 ELSE 0 END AS bit) AS in_stock
                %s
                JOIN dbo.products p ON p.id = v.product_id AND p.status = 'ACTIVE'
                LEFT JOIN dbo.brands b ON b.id = p.brand_id AND b.is_active = 1
                OUTER APPLY (
                    SELECT TOP (1) m.url FROM dbo.product_media m
                    WHERE m.product_id = p.id AND m.media_type = 'IMAGE' AND (m.variant_id = v.id OR m.variant_id IS NULL)
                    ORDER BY CASE WHEN m.variant_id = v.id THEN 0 ELSE 1 END, m.is_primary DESC, m.sort_order, m.id
                ) picture
                WHERE v.id > :after AND v.status = 'ACTIVE'
                    AND (:audit = 1 OR (picture.url IS NOT NULL AND shown.price > 0
                        AND (NULLIF(TRIM(p.short_description), N'') IS NOT NULL OR NULLIF(TRIM(p.description), N'') IS NOT NULL)))
                ORDER BY v.id
                """.formatted(CAN_BUY, VARIANT_PRICES);
        return jdbc.query(sql, new MapSqlParameterSource("after", after).addValue("size", size).addValue("audit", includeIncomplete ? 1 : 0)
                        .addValue("today", LocalDate.now()),
                (row, index) -> new MerchantProductResponse(row.getLong("id"), row.getString("sku"),
                        row.getString("slug"), row.getString("title"), row.getString("description"),
                        row.getString("url"), row.getString("brand"), row.getBigDecimal("price"),
                        row.getString("currency"), row.getBoolean("in_stock")));
    }

    /** The different words in the names customers can search for. */
    public List<String> findNameWords() {
        return jdbc.getJdbcOperations().queryForList("""
                SELECT DISTINCT LOWER(word.value) COLLATE Vietnamese_100_CS_AS
                FROM (
                    SELECT p.name FROM dbo.products p WHERE p.status = 'ACTIVE'
                    UNION ALL SELECT c.name FROM dbo.categories c WHERE c.is_active = 1
                    UNION ALL SELECT b.name FROM dbo.brands b WHERE b.is_active = 1
                ) names
                CROSS APPLY STRING_SPLIT(TRANSLATE(names.name, N',.;:()/-', N'        '), N' ') word
                WHERE LEN(word.value) > 1
                """, String.class);
    }

    private enum Match { TYPED, NO_ACCENTS, FIRST_WORD, SKU }

    private Result search(ProductFilter filter, List<SearchTerm> terms, Match match, int page, int size) {
        MapSqlParameterSource params = new MapSqlParameterSource("today", LocalDate.now());
        List<String> conditions = new ArrayList<>(List.of("p.status = 'ACTIVE'"));
        String with = "";
        String from = PRODUCT_TABLES;
        String order = "";

        if (match == Match.SKU) {
            params.addValue("sku", filter.query().strip());
            conditions.add("""
                    EXISTS (SELECT 1 FROM dbo.product_variants numbered WHERE numbered.product_id = p.id
                            AND numbered.status = 'ACTIVE' AND numbered.sku = :sku)
                    """);
        }
        if (!terms.isEmpty()) {
            from += SEARCH_TEXTS;
            List<TermSql> termSql = new ArrayList<>();
            for (SearchTerm term : terms) {
                termSql.add(new TermSql(term, match != Match.TYPED, params, termSql.size()));
            }
            conditions.add(match == Match.FIRST_WORD
                    ? termSql.get(0).matches("all", termSql.get(0).typedWord, true)
                    : all(termSql, term -> term.matches("all", term.typed, true)));
            order = match == Match.FIRST_WORD ? termSql.stream()
                    .map(term -> "IIF(" + term.matches("all", term.typed, true) + ", 1, 0)")
                    .collect(Collectors.joining(" + ")) + " DESC, "
                    : "CASE WHEN " + all(termSql, term -> term.matches("name", term.typedWord, false)) + " THEN 0"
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
        String facetWhere = " WHERE " + String.join(" AND ", conditions);
        List<String> variantConditions = new ArrayList<>(List.of("v.status = 'ACTIVE'"));
        if (filter.minPrice() != null) {
            params.addValue("minPrice", filter.minPrice());
            conditions.add("offer.min_price >= :minPrice");
            variantConditions.add("shown.price > 0 AND shown.price >= :minPrice");
        }
        if (filter.maxPrice() != null) {
            params.addValue("maxPrice", filter.maxPrice());
            conditions.add("offer.min_price <= :maxPrice");
            variantConditions.add("shown.price > 0 AND shown.price <= :maxPrice");
        }
        if (filter.inStockOnly()) {
            conditions.add("offer.in_stock = 1");
            variantConditions.add(CAN_BUY);
        }
        if (filter.discountedOnly()) {
            conditions.add("offer.discount > 0");
            variantConditions.add("shown.price > 0 AND shown.old_price > shown.price");
        }
        String eligibleVariant = String.join(" AND ", variantConditions);
        String where = " WHERE " + String.join(" AND ", conditions);
        boolean hasAttributes = !filter.attributeValues().isEmpty();
        if (hasAttributes) {
            params.addValue("values", filter.attributeValues()).addValue("valueCount", filter.attributeValues().size());
            String matches = """
                    AND %s AND EXISTS (
                        SELECT 1 FROM dbo.product_attributes pa
                        %s
                        WHERE pa.product_id = v.product_id AND %s AND av.id IN (:values)
                        HAVING COUNT(DISTINCT a.id) = (
                            SELECT CASE WHEN COUNT(*) = :valueCount THEN COUNT(DISTINCT chosen_value.attribute_id)
                                        ELSE -1 END
                            FROM dbo.attribute_values chosen_value
                            JOIN dbo.attributes chosen_attribute ON chosen_attribute.id = chosen_value.attribute_id
                            WHERE chosen_value.id IN (:values) AND chosen_value.is_active = 1
                                AND chosen_attribute.is_active = 1
                        )
                    )
                    """.formatted(eligibleVariant, ATTRIBUTE_VALUES, VALUE_APPLIES);
            from += OFFER_SQL.formatted(CAN_BUY,
                    ", STRING_AGG(CAST(v.id AS VARCHAR(MAX)), ',') AS matching_ids", VARIANT_PRICES, "\n" + matches);
            where = facetWhere + " AND offer.matching_ids IS NOT NULL";
        } else {
            from += OFFER;
        }

        Long total = jdbc.queryForObject(with + "SELECT COUNT(*) " + from + where, params, Long.class);
        List<FacetValue> facets = filter.includeFacets()
                ? facets(with, facetWhere, eligibleVariant, !terms.isEmpty(), filter.categorySlug(), params) : List.of();
        if (total == null || total == 0) {
            return new Result(List.of(), 0, facets, Map.of());
        }

        if (filter.sort() == ProductSort.BEST_SELLING) {
            from += SOLD_LAST_30_DAYS;
        }
        ViewWindow viewWindow = filter.sort().viewWindow();
        if (viewWindow != null) {
            LocalDate day = ViewWindow.today();
            params.addValue("viewsFrom", viewWindow.firstDay(day)).addValue("viewsTo", day);
            from += """
                     OUTER APPLY (SELECT SUM(CAST(views AS bigint)) AS total FROM dbo.product_views
                         WHERE product_id = p.id AND viewed_on BETWEEN :viewsFrom AND :viewsTo) seen
                    """;
        }
        order = switch (filter.sort()) {
            case DEFAULT -> order + IN_STOCK_FIRST;
            case BEST_SELLING -> "COALESCE(sold.quantity, 0) DESC, " + IN_STOCK_FIRST;
            case VIEWS_DAY, VIEWS_WEEK, VIEWS_MONTH -> IN_STOCK_FIRST + "COALESCE(seen.total, 0) DESC, ";
            case BIGGEST_DISCOUNT -> IN_STOCK_FIRST + "offer.discount DESC, ";
            case PRICE_ASC -> NO_PRICE_LAST + "offer.min_price ASC, ";
            case PRICE_DESC -> NO_PRICE_LAST + "offer.min_price DESC, ";
            case NAME_ASC -> "p.name COLLATE Vietnamese_100_CI_AS ASC, ";
        };
        params.addValue("offset", (long) page * size).addValue("size", size);
        Map<Long, List<Long>> matchingVariants = new HashMap<>();
        String columns = hasAttributes ? "p.id, offer.matching_ids " : "p.id ";
        List<Long> ids = jdbc.query(
                with + "SELECT " + columns + from + where + " ORDER BY " + order + NEWEST_FIRST
                        + " OFFSET :offset ROWS FETCH NEXT :size ROWS ONLY",
                params, (row, index) -> {
                    long id = row.getLong("id");
                    if (hasAttributes) {
                        matchingVariants.put(id, Arrays.stream(row.getString("matching_ids").split(","))
                                .map(Long::valueOf).toList());
                    }
                    return id;
                });
        return new Result(ids, total, facets, matchingVariants);
    }

    /** Counts each value in the base search, before the chosen attributes narrow it. */
    private List<FacetValue> facets(String with, String where, String eligibleVariant, boolean searching,
                                    String category, MapSqlParameterSource params) {
        String separator = with.isEmpty() ? "WITH " : ", ";
        boolean cookware = "noi".equals(category) || "chao".equals(category);
        String scope = cookware ? "AND a.slug IN ('chat-lieu', 'duong-kinh', 'dung-bep')" : "";
        String sql = with + separator + "matching AS (SELECT p.id " + PRODUCT_TABLES
                + (searching ? SEARCH_TEXTS : "") + where + ") "
                + """
                SELECT TOP (160) a.id AS attribute_id, a.name, a.slug, av.id AS value_id, av.value,
                       COUNT_BIG(DISTINCT v.product_id) AS product_count
                %s
                JOIN matching ON matching.id = v.product_id
                %s
                WHERE %s AND %s %s
                GROUP BY a.id, a.name, a.slug, av.id, av.value, a.sort_order, av.sort_order
                ORDER BY CASE a.slug WHEN 'chat-lieu' THEN 0 WHEN 'duong-kinh' THEN 1 WHEN 'dung-bep' THEN 2 ELSE 3 END,
                         a.sort_order, a.name, a.id,
                         CASE WHEN a.slug = 'duong-kinh'
                              THEN COALESCE(TRY_CONVERT(int, REPLACE(av.value, N' cm', N'')), 2147483647) END,
                         av.sort_order, av.value, av.id
                """.formatted(VARIANT_PRICES, FACET_VALUES, eligibleVariant, VALUE_APPLIES, scope);
        return jdbc.query(sql, params, (row, index) -> new FacetValue(
                row.getLong("attribute_id"), cookware ? switch (row.getString("slug")) {
                    case "duong-kinh" -> "Kích thước";
                    case "dung-bep" -> "Loại bếp";
                    default -> row.getString("name");
                } : row.getString("name"), row.getLong("value_id"),
                row.getString("value"), row.getLong("product_count")));
    }

    /**
     * K nearest neighbours: the {@code size} products closest to the ones the customer looked at, best first. Closeness
     * adds up the same category, words shared by name and short description (cosine of TF-IDF weights, so a rare word
     * such as "nghiến" says more than "nhựa"), a similar price, shared attribute values and being bought in the same
     * order. With several products a candidate close to many of them wins.
     */
    public List<Long> findNearest(List<Long> productIds, int size) {
        String sql = """
                WITH mine AS (
                    SELECT p.id, p.category_id, c.parent_id, offer.min_price
                    FROM dbo.products p JOIN dbo.categories c ON c.id = p.category_id
                """ + OFFER + """
                    WHERE p.id IN (:productIds)
                ),
                words AS (
                    SELECT DISTINCT p.id, LOWER(word.value) COLLATE Vietnamese_100_CI_AS AS word
                    FROM dbo.products p
                    CROSS APPLY STRING_SPLIT(
                        TRANSLATE(CONCAT(p.name, N' ', p.short_description), N',.;:()/-', N'        '), N' ') word
                    WHERE p.status = 'ACTIVE' AND LEN(word.value) > 1
                ),
                weights AS (
                    SELECT word, LOG(1.0 + (SELECT COUNT(*) FROM dbo.products WHERE status = 'ACTIVE') * 1.0 / COUNT(*)) AS weight
                    FROM words GROUP BY word
                ),
                lengths AS (
                    SELECT w.id, SQRT(SUM(k.weight * k.weight)) AS length
                    FROM words w JOIN weights k ON k.word = w.word GROUP BY w.id
                ),
                same_words AS (
                    SELECT mine_word.id AS mine_id, w.id,
                           SUM(k.weight * k.weight) / (MIN(mine_length.length) * MIN(l.length)) AS cosine
                    FROM words mine_word
                    JOIN words w ON w.word = mine_word.word AND w.id <> mine_word.id
                    JOIN weights k ON k.word = w.word
                    JOIN lengths l ON l.id = w.id
                    JOIN lengths mine_length ON mine_length.id = mine_word.id
                    WHERE mine_word.id IN (:productIds)
                    GROUP BY mine_word.id, w.id
                )
                SELECT p.id
                """ + FROM_ACTIVE_PRODUCTS + """
                CROSS JOIN mine
                LEFT JOIN same_words ON same_words.id = p.id AND same_words.mine_id = mine.id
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
                WHERE p.status = 'ACTIVE' AND p.id NOT IN (:productIds)
                GROUP BY p.id, p.created_at, offer.in_stock
                ORDER BY COALESCE(offer.in_stock, 0) DESC,
                    SUM(CASE WHEN p.category_id = mine.category_id THEN 40
                             WHEN c.parent_id = mine.parent_id THEN 15 ELSE 0 END
                        + 30 * COALESCE(same_words.cosine, 0)
                        + 10 * IIF(same_orders.total > 3, 3, same_orders.total)
                        + 5 * IIF(shared_values.total > 3, 3, shared_values.total)
                        + CASE WHEN offer.min_price BETWEEN mine.min_price * 0.7 AND mine.min_price * 1.3
                               THEN 10 ELSE 0 END) DESC,
                    p.created_at DESC, p.id DESC
                OFFSET 0 ROWS FETCH NEXT :size ROWS ONLY
                """;
        return jdbc.queryForList(
                sql, new MapSqlParameterSource("productIds", productIds).addValue("size", size)
                        .addValue("today", LocalDate.now()), Long.class);
    }

    /**
     * Products a text is about: those in the categories it mentions, and those whose own name is mostly in the text.
     * Rare name words count more (TF-IDF), so "nghiến" says more than "nhựa".
     */
    public List<Long> findMentioned(Map<Long, Integer> categoryWeights, String text, int size) {
        MapSqlParameterSource params = new MapSqlParameterSource("text", text).addValue("size", size)
                .addValue("today", LocalDate.now());
        StringBuilder categoryScore = new StringBuilder("CASE p.category_id");
        categoryWeights.forEach((id, weight) -> {
            int index = params.getValues().size();
            params.addValue("category" + index, id).addValue("weight" + index, weight);
            categoryScore.append(" WHEN :category").append(index).append(" THEN :weight").append(index);
        });
        String mentioned = categoryWeights.isEmpty() ? "0" : categoryScore.append(" ELSE 0 END").toString();
        String sql = """
                WITH name_words AS (
                    SELECT DISTINCT p.id, LOWER(word.value) COLLATE Vietnamese_100_CI_AS AS word
                    FROM dbo.products p
                    CROSS APPLY STRING_SPLIT(TRANSLATE(p.name, N',.;:()/-', N'        '), N' ') word
                    WHERE p.status = 'ACTIVE' AND LEN(word.value) > 1
                ),
                weights AS (
                    SELECT word, LOG(1.0 + (SELECT COUNT(*) FROM dbo.products WHERE status = 'ACTIVE') * 1.0 / COUNT(*)) AS weight
                    FROM name_words GROUP BY word
                ),
                text_words AS (
                    SELECT DISTINCT value COLLATE Vietnamese_100_CI_AS AS word
                    FROM STRING_SPLIT(TRANSLATE(REPLACE(REPLACE(CAST(:text AS NVARCHAR(MAX)), NCHAR(10), N' '), NCHAR(13), N' '),
                        N',.;:()/-!?"#', N'            '), N' ')
                ),
                coverage AS (
                    SELECT n.id, SUM(IIF(t.word IS NULL, 0, w.weight)) / SUM(w.weight) AS share
                    FROM name_words n
                    JOIN weights w ON w.word = n.word
                    LEFT JOIN text_words t ON t.word = n.word
                    GROUP BY n.id
                )
                SELECT p.id
                """ + FROM_ACTIVE_PRODUCTS + """
                JOIN coverage ON coverage.id = p.id
                WHERE p.status = 'ACTIVE' AND (%1$s > 0 OR coverage.share >= 0.7)
                ORDER BY COALESCE(offer.in_stock, 0) DESC, %1$s * 10 + 30 * coverage.share DESC,
                    p.created_at DESC, p.id DESC
                OFFSET 0 ROWS FETCH NEXT :size ROWS ONLY
                """.formatted(mentioned);
        return jdbc.queryForList(sql, params, Long.class);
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
