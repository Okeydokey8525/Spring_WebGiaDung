package vn.homestore.api.shop.infrastructure;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;
import vn.homestore.api.shop.api.ShopPolicyController.Action;
import vn.homestore.api.shop.api.ShopPolicyController.Draft;
import vn.homestore.api.shop.api.ShopPolicyController.Kind;
import vn.homestore.api.shop.api.ShopPolicyController.Published;

import java.util.List;

@Repository
public class ShopPolicyRepository {
    private static final RowMapper<Draft> DRAFT = (row, index) -> new Draft(
            Kind.valueOf(row.getString("kind")), row.getString("draft_body"), row.getString("published_body"));
    private final JdbcTemplate jdbc;

    public ShopPolicyRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<Draft> drafts() {
        return jdbc.query("SELECT kind, draft_body, published_body FROM dbo.shop_policies ORDER BY kind", DRAFT);
    }

    public List<Published> published() {
        return jdbc.query("""
                SELECT kind, published_body FROM dbo.shop_policies WHERE published_body IS NOT NULL ORDER BY kind
                """, (row, index) -> new Published(Kind.valueOf(row.getString("kind")), row.getString("published_body")));
    }

    public Draft edit(Kind kind, Action action, String body) {
        switch (action) {
            case SAVE_DRAFT -> jdbc.update("UPDATE dbo.shop_policies SET draft_body = ? WHERE kind = ?", body, kind.name());
            case PUBLISH -> jdbc.update("UPDATE dbo.shop_policies SET draft_body = ?, published_body = ? WHERE kind = ?",
                    body, body, kind.name());
            case HIDE -> jdbc.update("UPDATE dbo.shop_policies SET published_body = NULL WHERE kind = ?", kind.name());
        }
        return jdbc.queryForObject("SELECT kind, draft_body, published_body FROM dbo.shop_policies WHERE kind = ?",
                DRAFT, kind.name());
    }
}
