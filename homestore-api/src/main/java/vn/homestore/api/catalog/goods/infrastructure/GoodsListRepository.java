package vn.homestore.api.catalog.goods.infrastructure;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;
import vn.homestore.api.catalog.goods.api.GoodsPageResponse;
import vn.homestore.api.catalog.goods.application.GoodsTab;
import vn.homestore.api.common.text.SearchText;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/** The owner's goods list, hidden goods included. Archived products never appear. */
@Repository
public class GoodsListRepository {

    private static final int MAX_WORDS = 8;
    private static final Set<String> COUNTING_WORDS = Set.of(
            "bộ", "set", "combo", "cái", "chiếc", "đôi", "cặp", "gói", "túi", "hộp", "lốc", "vỉ", "bịch");

    /** sold_out: no kind can be bought. running_low: at least one kind is at or under its own warning level. */
    private static final String GOODS = """
            WITH goods AS (
                SELECT p.id, p.slug, p.name, c.name AS category_name, p.created_at,
                       CASE WHEN p.status = 'ACTIVE' THEN 1 ELSE 0 END AS on_sale,
                       picture.url AS image_url, kinds.min_price, kinds.max_price,
                       COALESCE(kinds.total, 0) AS kind_count, COALESCE(kinds.quantity, 0) AS quantity,
                       CASE WHEN COALESCE(kinds.can_buy, 0) = 0 THEN 1 ELSE 0 END AS sold_out,
                       COALESCE(kinds.running_low, 0) AS running_low
                FROM dbo.products p
                JOIN dbo.categories c ON c.id = p.category_id
                OUTER APPLY (
                    SELECT MIN(v.price) AS min_price, MAX(v.price) AS max_price, COUNT(*) AS total,
                           SUM(COALESCE(i.quantity_on_hand - i.reserved_quantity, 0)) AS quantity,
                           MAX(CASE WHEN i.id IS NULL OR i.allow_backorder = 1
                                      OR i.quantity_on_hand > i.reserved_quantity THEN 1 ELSE 0 END) AS can_buy,
                           MAX(CASE WHEN i.allow_backorder = 0
                                     AND i.quantity_on_hand - i.reserved_quantity <= i.low_stock_threshold
                                    THEN 1 ELSE 0 END) AS running_low
                    FROM dbo.product_variants v
                    LEFT JOIN dbo.inventory_items i ON i.variant_id = v.id
                    WHERE v.product_id = p.id AND v.status = 'ACTIVE'
                ) kinds
                OUTER APPLY (
                    SELECT TOP 1 m.url FROM dbo.product_media m
                    WHERE m.product_id = p.id AND m.media_type = 'IMAGE'
                    ORDER BY m.is_primary DESC, m.sort_order, m.id
                ) picture
                WHERE p.status <> 'ARCHIVED'
            """;

    /** Accents are ignored: the owner searches fast, on a phone. The collation keeps đ apart from d, hence REPLACE. */
    private static final String NAME_OR_CODE_HAS_WORD = """
             AND (REPLACE(REPLACE(p.name COLLATE Latin1_General_100_BIN2, N'đ', N'd'), N'Đ', N'D')
                      COLLATE Latin1_General_100_CI_AI LIKE :%1$s
                  OR EXISTS (SELECT 1 FROM dbo.product_variants code
                             WHERE code.product_id = p.id AND code.sku LIKE :%1$s))
            """;

    private final NamedParameterJdbcTemplate jdbc;

    public GoodsListRepository(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public GoodsPageResponse find(String query, GoodsTab tab, int page, int size) {
        MapSqlParameterSource params = new MapSqlParameterSource();
        StringBuilder goods = new StringBuilder(GOODS);
        for (String word : words(query)) {
            String parameter = "word" + params.getValues().size();
            params.addValue(parameter, "%" + word + "%");
            goods.append(NAME_OR_CODE_HAS_WORD.formatted(parameter));
        }
        goods.append(")\n");

        GoodsPageResponse.Counts counts = jdbc.queryForObject(goods + """
                SELECT COUNT(*) AS everything,
                       COALESCE(SUM(on_sale), 0) AS selling,
                       COUNT(CASE WHEN on_sale = 1 AND sold_out = 0 AND running_low = 1 THEN 1 END) AS low,
                       COUNT(CASE WHEN on_sale = 1 AND sold_out = 1 THEN 1 END) AS sold_out,
                       COUNT(CASE WHEN on_sale = 0 THEN 1 END) AS hidden
                FROM goods
                """, params, (row, index) -> new GoodsPageResponse.Counts(
                row.getLong("everything"), row.getLong("selling"), row.getLong("low"),
                row.getLong("sold_out"), row.getLong("hidden")));

        String chosen = switch (tab) {
            case ALL -> "";
            case SELLING -> " WHERE on_sale = 1";
            case LOW -> " WHERE on_sale = 1 AND sold_out = 0 AND running_low = 1";
            case OUT -> " WHERE on_sale = 1 AND sold_out = 1";
            case HIDDEN -> " WHERE on_sale = 0";
        };
        long total = switch (tab) {
            case ALL -> counts.all();
            case SELLING -> counts.selling();
            case LOW -> counts.low();
            case OUT -> counts.out();
            case HIDDEN -> counts.hidden();
        };

        params.addValue("offset", (long) page * size).addValue("size", size);
        List<GoodsPageResponse.Row> rows = jdbc.query(goods + "SELECT * FROM goods" + chosen
                + " ORDER BY created_at DESC, id DESC OFFSET :offset ROWS FETCH NEXT :size ROWS ONLY", params,
                GoodsListRepository::toRow);
        return new GoodsPageResponse(rows, total, counts);
    }

    /** Goods taken out of the shop are missing from the result. */
    public Map<Long, GoodsPageResponse.Row> findByIds(Collection<Long> ids) {
        if (ids.isEmpty()) {
            return Map.of();
        }
        return jdbc.query(GOODS + " AND p.id IN (:ids))\nSELECT * FROM goods",
                        new MapSqlParameterSource("ids", ids), GoodsListRepository::toRow).stream()
                .collect(Collectors.toMap(GoodsPageResponse.Row::id, Function.identity()));
    }

    private static GoodsPageResponse.Row toRow(ResultSet row, int index) throws SQLException {
        return new GoodsPageResponse.Row(
                row.getLong("id"), row.getString("slug"), row.getString("name"),
                row.getString("category_name"), row.getBoolean("on_sale"), row.getString("image_url"),
                row.getBigDecimal("min_price"), row.getBigDecimal("max_price"), row.getInt("kind_count"),
                row.getInt("quantity"), row.getBoolean("sold_out"), row.getBoolean("running_low"));
    }

    /**
     * Vietnamese names start with what the thing is ("Thớt gỗ nghiến"), so the first word decides and the others only
     * break ties. "gỗ" alone must not put a chair next to the chopping boards.
     */
    public Optional<Long> suggestCategory(String name) {
        List<String> words = Stream.of(SearchText.normalize(name).split("[^\\p{L}\\p{N}]+"))
                .filter(word -> !word.isEmpty() && !COUNTING_WORDS.contains(word) && !Character.isDigit(word.charAt(0)))
                .limit(MAX_WORDS)
                .toList();
        if (words.isEmpty()) {
            return Optional.empty();
        }

        MapSqlParameterSource params = new MapSqlParameterSource();
        StringBuilder score = new StringBuilder("0");
        for (int index = 0; index < words.size(); index++) {
            params.addValue("word" + index, "%[^0-9a-z]" + words.get(index) + "[^0-9a-z]%");
            score.append(" + CASE WHEN names.text COLLATE Vietnamese_100_CI_AS LIKE :word").append(index)
                    .append(" THEN ").append(index == 0 ? 10 : 1).append(" ELSE 0 END");
        }
        return jdbc.queryForList("""
                SELECT TOP 1 names.category_id
                FROM (
                    SELECT c.id AS category_id, CONCAT(N' ', c.name, N' ') AS text
                    FROM dbo.categories c WHERE c.is_active = 1
                    UNION ALL
                    SELECT p.category_id, CONCAT(N' ', p.name, N' ')
                    FROM dbo.products p JOIN dbo.categories c ON c.id = p.category_id AND c.is_active = 1
                    WHERE p.status <> 'ARCHIVED'
                ) names
                CROSS APPLY (SELECT %s AS score) s
                WHERE s.score >= 10
                GROUP BY names.category_id
                ORDER BY MAX(s.score) DESC, COUNT(*) DESC, names.category_id
                """.formatted(score), params, Long.class).stream().findFirst();
    }

    /** Only letters and digits are left, so there is no LIKE wildcard to escape. */
    private static List<String> words(String query) {
        if (query == null) {
            return List.of();
        }
        return Stream.of(SearchText.removeAccents(SearchText.normalize(query)).split("[^\\p{L}\\p{N}]+"))
                .filter(word -> !word.isEmpty())
                .limit(MAX_WORDS)
                .toList();
    }
}
