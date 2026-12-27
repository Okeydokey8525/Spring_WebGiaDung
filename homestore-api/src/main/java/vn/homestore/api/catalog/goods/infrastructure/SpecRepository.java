package vn.homestore.api.catalog.goods.infrastructure;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.ArrayList;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Repository
public class SpecRepository {

    private final NamedParameterJdbcTemplate jdbc;

    public SpecRepository(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<String> namesOfCategory(Long categoryId) {
        return jdbc.queryForList("""
                SELECT a.name
                FROM dbo.category_attributes ca JOIN dbo.attributes a ON a.id = ca.attribute_id
                WHERE ca.category_id = :category
                ORDER BY ca.sort_order
                """, new MapSqlParameterSource("category", categoryId), String.class);
    }

    public void replaceForCategory(Long categoryId, List<Long> attributeIds) {
        jdbc.update("DELETE FROM dbo.category_attributes WHERE category_id = :category",
                new MapSqlParameterSource("category", categoryId));
        for (int index = 0; index < attributeIds.size(); index++) {
            jdbc.update("""
                    INSERT INTO dbo.category_attributes (category_id, attribute_id, sort_order)
                    VALUES (:category, :attribute, :position)
                    """, new MapSqlParameterSource("category", categoryId)
                    .addValue("attribute", attributeIds.get(index))
                    .addValue("position", index));
        }
    }

    /** Specs on goods of this category and its nearest relatives; goods of the category itself count three times. */
    public List<String> namesOnSimilarGoods(Long categoryId, int limit) {
        return jdbc.queryForList("""
                SELECT TOP (:limit) a.name
                FROM dbo.categories wanted
                JOIN dbo.categories c ON c.id = wanted.id OR c.id = wanted.parent_id OR c.parent_id = wanted.id
                    OR c.parent_id = wanted.parent_id
                JOIN dbo.products p ON p.category_id = c.id AND p.status <> 'ARCHIVED'
                JOIN dbo.product_attributes pa ON pa.product_id = p.id
                JOIN dbo.attributes a ON a.id = pa.attribute_id AND a.is_active = 1
                WHERE wanted.id = :category
                GROUP BY a.id, a.name
                ORDER BY SUM(CASE WHEN c.id = wanted.id THEN 3 ELSE 1 END) DESC, MIN(pa.sort_order), a.name
                """, new MapSqlParameterSource("category", categoryId).addValue("limit", limit), String.class);
    }

    /** What the shop has written for each of these specs: on goods of this category first, then its relatives. */
    public Map<String, List<String>> commonValues(Long categoryId, Collection<String> names, int limit) {
        Map<String, List<String>> values = new HashMap<>();
        if (names.isEmpty()) {
            return values;
        }
        jdbc.query("""
                SELECT name, value
                FROM (
                    SELECT a.name, av.value,
                           ROW_NUMBER() OVER (PARTITION BY a.id ORDER BY
                               SUM(CASE WHEN c.id = wanted.id THEN 1 ELSE 0 END) DESC,
                               SUM(CASE WHEN c.id = wanted.parent_id OR c.parent_id IN (wanted.id, wanted.parent_id)
                                   THEN 1 ELSE 0 END) DESC,
                               COUNT(*) DESC, av.value) AS place
                    FROM dbo.categories wanted
                    CROSS JOIN dbo.attributes a
                    JOIN dbo.attribute_values av ON av.attribute_id = a.id AND av.is_active = 1
                    JOIN dbo.product_attribute_values used ON used.attribute_value_id = av.id
                    JOIN dbo.product_attributes pa ON pa.id = used.product_attribute_id
                    JOIN dbo.products p ON p.id = pa.product_id AND p.status <> 'ARCHIVED'
                    LEFT JOIN dbo.categories c ON c.id = p.category_id
                    WHERE wanted.id = :category AND a.name IN (:names)
                    GROUP BY a.id, a.name, av.id, av.value
                ) ranked
                WHERE place <= :limit
                ORDER BY name, place
                """, new MapSqlParameterSource("category", categoryId).addValue("names", names).addValue("limit", limit),
                row -> {
                    values.computeIfAbsent(row.getString("name"), name -> new ArrayList<>()).add(row.getString("value"));
                });
        return values;
    }
}
