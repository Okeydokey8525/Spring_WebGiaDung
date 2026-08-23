package vn.homestore.api.catalog.product.infrastructure;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import vn.homestore.api.catalog.product.api.PublicProductAttributeResponse;
import vn.homestore.api.catalog.product.api.PublicProductAttributeValueResponse;
import vn.homestore.api.catalog.product.api.PublicVariantAttributeValueResponse;

import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Repository
public class PublicProductAttributeQueryService {

    private final JdbcTemplate jdbcTemplate;

    public PublicProductAttributeQueryService(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public List<PublicProductAttributeResponse> getAttributesForProduct(Long productId) {
        String sql = """
            SELECT 
                a.id AS attribute_id, 
                a.name AS attribute_name, 
                a.slug AS attribute_slug,
                av.id AS value_id, 
                av.value AS value_name, 
                av.slug AS value_slug
            FROM product_attributes pa
            JOIN attributes a ON pa.attribute_id = a.id
            JOIN product_attribute_values pav ON pa.id = pav.product_attribute_id
            JOIN attribute_values av ON pav.attribute_value_id = av.id
            WHERE pa.product_id = ?
            ORDER BY pa.sort_order ASC, a.name ASC, pav.sort_order ASC, av.value ASC
            """;

        Map<Long, PublicProductAttributeResponseBuilder> map = new LinkedHashMap<>();

        try {
            jdbcTemplate.query(sql, rs -> {
                Long attrId = rs.getLong("attribute_id");
                String attrName = rs.getString("attribute_name");
                String attrSlug = rs.getString("attribute_slug");

                Long valId = rs.getLong("value_id");
                String valName = rs.getString("value_name");
                String valSlug = rs.getString("value_slug");

                map.putIfAbsent(attrId, new PublicProductAttributeResponseBuilder(attrId, attrName, attrSlug));
                if (valId != 0 && valName != null) {
                    map.get(attrId).addValue(new PublicProductAttributeValueResponse(valId, valName, valSlug));
                }
            }, productId);
        } catch (Exception e) {
            return List.of();
        }

        return map.values().stream()
                .map(PublicProductAttributeResponseBuilder::build)
                .toList();
    }

    public Map<Long, List<PublicVariantAttributeValueResponse>> getVariantAttributes(List<Long> variantIds) {
        if (variantIds == null || variantIds.isEmpty()) {
            return Map.of();
        }

        String inSql = String.join(",", Collections.nCopies(variantIds.size(), "?"));
        String sql = """
            SELECT 
                vav.variant_id,
                vav.product_attribute_id,
                vav.attribute_value_id,
                a.name AS attribute_name,
                a.slug AS attribute_slug,
                av.value AS value_name,
                av.slug AS value_slug
            FROM variant_attribute_values vav
            JOIN product_attributes pa ON vav.product_attribute_id = pa.id
            JOIN attributes a ON pa.attribute_id = a.id
            JOIN attribute_values av ON vav.attribute_value_id = av.id
            WHERE vav.variant_id IN (%s)
            ORDER BY pa.sort_order ASC, a.name ASC, av.value ASC
            """.formatted(inSql);

        Map<Long, List<PublicVariantAttributeValueResponse>> map = new LinkedHashMap<>();

        try {
            jdbcTemplate.query(sql, rs -> {
                Long variantId = rs.getLong("variant_id");
                Long paId = rs.getLong("product_attribute_id");
                Long avId = rs.getLong("attribute_value_id");
                String attrName = rs.getString("attribute_name");
                String attrSlug = rs.getString("attribute_slug");
                String valName = rs.getString("value_name");
                String valSlug = rs.getString("value_slug");

                map.computeIfAbsent(variantId, k -> new ArrayList<>())
                        .add(new PublicVariantAttributeValueResponse(paId, avId, attrName, attrSlug, valName, valSlug));
            }, variantIds.toArray());
        } catch (Exception e) {
            return Map.of();
        }

        return map;
    }

    private static class PublicProductAttributeResponseBuilder {
        private final Long id;
        private final String name;
        private final String slug;
        private final List<PublicProductAttributeValueResponse> values = new ArrayList<>();

        public PublicProductAttributeResponseBuilder(Long id, String name, String slug) {
            this.id = id;
            this.name = name;
            this.slug = slug;
        }

        public void addValue(PublicProductAttributeValueResponse value) {
            this.values.add(value);
        }

        public PublicProductAttributeResponse build() {
            return new PublicProductAttributeResponse(id, name, slug, List.copyOf(values));
        }
    }
}
