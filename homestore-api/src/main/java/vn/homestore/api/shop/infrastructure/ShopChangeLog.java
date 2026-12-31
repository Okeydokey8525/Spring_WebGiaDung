package vn.homestore.api.shop.infrastructure;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Repository;
import vn.homestore.api.identity.security.SignedInUser;
import vn.homestore.api.shop.api.ShopChangesResponse;
import vn.homestore.api.shop.domain.ShopChangeKind;

import java.math.BigDecimal;
import java.sql.Timestamp;
import java.time.LocalDateTime;

/**
 * Who changed what, written in the same transaction as the change so neither exists without the other. Rows are only
 * added. Sales are not here: the orders already tell them.
 */
@Repository
public class ShopChangeLog {

    private static final int MAX_SUBJECT = 500;

    private final NamedParameterJdbcTemplate jdbc;

    public ShopChangeLog(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public void priceChanged(Long variantId, BigDecimal before, BigDecimal after) {
        if (before.compareTo(after) != 0) {
            addForVariant(ShopChangeKind.PRICE, variantId, before, after);
        }
    }

    public void stockChanged(Long variantId, int before, int after) {
        if (before != after) {
            addForVariant(ShopChangeKind.STOCK, variantId, BigDecimal.valueOf(before), BigDecimal.valueOf(after));
        }
    }

    public void orderCancelled(Long orderId, String orderNumber, String customerName) {
        add(ShopChangeKind.ORDER_CANCELLED, orderNumber + " của " + customerName, orderId);
    }

    /** @param what the finished sentence part, e.g. "Sửa đợt giảm giá “Tết”" */
    public void promotionChanged(Long promotionId, String what) {
        add(ShopChangeKind.PROMOTION, what, promotionId);
    }

    public void paymentDetailsChanged() {
        add(ShopChangeKind.PAYMENT_SETTINGS, "Thay đổi thông tin nhận chuyển khoản", null);
    }

    public ShopChangesResponse find(ShopChangeKind kind, int page, int size) {
        MapSqlParameterSource params = new MapSqlParameterSource("kind", kind == null ? null : kind.name())
                .addValue("offset", (long) page * size)
                .addValue("size", size);
        String chosen = kind == null ? "" : " WHERE kind = :kind";
        Long total = jdbc.queryForObject("SELECT COUNT(*) FROM dbo.shop_changes" + chosen, params, Long.class);
        return new ShopChangesResponse(jdbc.query("""
                SELECT id, kind, actor_name, subject, target_id, old_value, new_value, changed_at
                FROM dbo.shop_changes%s
                ORDER BY id DESC OFFSET :offset ROWS FETCH NEXT :size ROWS ONLY
                """.formatted(chosen), params, (row, index) -> new ShopChangesResponse.Change(
                row.getLong("id"), ShopChangeKind.valueOf(row.getString("kind")), row.getString("actor_name"),
                row.getString("subject"), row.getObject("target_id", Long.class),
                row.getBigDecimal("old_value"), row.getBigDecimal("new_value"),
                row.getObject("changed_at", Timestamp.class).toLocalDateTime())), total == null ? 0 : total);
    }

    private void addForVariant(ShopChangeKind kind, Long variantId, BigDecimal before, BigDecimal after) {
        jdbc.update("""
                INSERT INTO dbo.shop_changes (kind, actor_id, actor_name, subject, target_id, old_value, new_value, changed_at)
                SELECT :kind, :actorId, :actorName,
                       LEFT(CASE WHEN v.title = p.name THEN p.name ELSE CONCAT(p.name, N', ', v.title) END, 500),
                       p.id, :before, :after, :now
                FROM dbo.product_variants v JOIN dbo.products p ON p.id = v.product_id
                WHERE v.id = :variantId
                """, change(kind).addValue("variantId", variantId).addValue("before", before).addValue("after", after));
    }

    private void add(ShopChangeKind kind, String subject, Long targetId) {
        jdbc.update("""
                INSERT INTO dbo.shop_changes (kind, actor_id, actor_name, subject, target_id, changed_at)
                VALUES (:kind, :actorId, :actorName, :subject, :targetId, :now)
                """, change(kind).addValue("targetId", targetId)
                .addValue("subject", subject.length() > MAX_SUBJECT ? subject.substring(0, MAX_SUBJECT) : subject));
    }

    private static MapSqlParameterSource change(ShopChangeKind kind) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        return new MapSqlParameterSource("kind", kind.name())
                .addValue("now", LocalDateTime.now())
                .addValue("actorId", SignedInUser.current().map(SignedInUser::accountId).orElse(null))
                .addValue("actorName", SignedInUser.current().map(SignedInUser::fullName)
                        .orElse(authentication == null ? "Hệ thống" : authentication.getName()));
    }
}
