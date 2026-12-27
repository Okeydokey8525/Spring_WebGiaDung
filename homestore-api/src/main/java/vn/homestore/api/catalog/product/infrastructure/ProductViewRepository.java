package vn.homestore.api.catalog.product.infrastructure;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;

@Repository
public class ProductViewRepository {

    private final NamedParameterJdbcTemplate jdbc;

    public ProductViewRepository(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /** Does nothing for a product that is not on sale. HOLDLOCK keeps two first views of a day from both inserting. */
    public void count(String slug, LocalDate day) {
        jdbc.update("""
                MERGE dbo.product_views WITH (HOLDLOCK) AS counted
                USING (SELECT id FROM dbo.products WHERE slug = :slug AND status = 'ACTIVE') AS product
                ON counted.product_id = product.id AND counted.viewed_on = :day
                WHEN MATCHED THEN UPDATE SET views = counted.views + 1
                WHEN NOT MATCHED THEN INSERT (product_id, viewed_on, views) VALUES (product.id, :day, 1);
                """, new MapSqlParameterSource("slug", slug).addValue("day", day));
    }
}
