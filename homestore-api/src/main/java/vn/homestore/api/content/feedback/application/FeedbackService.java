package vn.homestore.api.content.feedback.application;

import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import vn.homestore.api.common.error.InvalidRequestException;
import vn.homestore.api.common.error.ResourceConflictException;
import vn.homestore.api.common.error.ResourceNotFoundException;

import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class FeedbackService {
    public enum Kind { REVIEW, QUESTION, SUPPORT }

    public record Entry(long id, Kind kind, Integer rating, String body, String reply,
                        LocalDateTime createdAt, Long threadId) {}

    public record Work(long id, Kind kind, Integer rating, String body, String reply, LocalDateTime createdAt,
                       String product, String customer, boolean visible, boolean handled, Long threadId, Long orderId) {}

    private final JdbcTemplate jdbc;

    public FeedbackService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<Entry> published(String slug) {
        return jdbc.query("""
                SELECT TOP (40) f.id, f.kind, f.rating, f.body, f.reply, f.created_at
                FROM dbo.customer_feedback f JOIN dbo.products p ON p.id = f.product_id
                WHERE p.slug = ? AND p.status = 'ACTIVE' AND f.visible = 1
                ORDER BY f.id DESC
                """, (row, index) -> new Entry(row.getLong("id"), Kind.valueOf(row.getString("kind")),
                row.getObject("rating", Integer.class), row.getString("body"), row.getString("reply"),
                row.getTimestamp("created_at").toLocalDateTime(), null), slug);
    }

    public List<Entry> support(long userId) {
        return jdbc.query("""
                SELECT TOP (30) id, kind, rating, body, reply, created_at, thread_id
                FROM dbo.customer_feedback WHERE user_id = ? AND kind = 'SUPPORT'
                ORDER BY id DESC
                """, (row, index) -> new Entry(row.getLong("id"), Kind.SUPPORT, null, row.getString("body"),
                row.getString("reply"), row.getTimestamp("created_at").toLocalDateTime(),
                row.getObject("thread_id", Long.class)), userId);
    }

    public void postProduct(long userId, String slug, Kind kind, Integer rating, String body) {
        if (kind != Kind.REVIEW && kind != Kind.QUESTION) {
            throw new InvalidRequestException("Chọn đánh giá hoặc hỏi về sản phẩm.");
        }
        if ((kind == Kind.REVIEW) != (rating != null)) {
            throw new InvalidRequestException("Đánh giá cần chọn từ 1 đến 5 sao.");
        }
        Long productId = jdbc.query("SELECT id FROM dbo.products WHERE slug = ? AND status = 'ACTIVE'",
                (row, index) -> row.getLong("id"), slug).stream().findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm."));
        if (kind == Kind.REVIEW && jdbc.queryForObject("""
                SELECT COUNT(*) FROM dbo.orders o JOIN dbo.order_items i ON i.order_id = o.id
                WHERE o.user_id = ? AND o.order_status = 'DELIVERED' AND i.product_id = ?
                """, Integer.class, userId, productId) == 0) {
            throw new InvalidRequestException("Bạn có thể đánh giá sau khi nhận sản phẩm từ đơn đã đặt bằng tài khoản này.");
        }
        post(userId, productId, kind, rating, body, null);
    }

    @Transactional
    public void postSupport(long userId, String body, Long thread) {
        Long root = null;
        if (thread != null) {
            root = jdbc.query("""
                    SELECT COALESCE(thread_id, id) FROM dbo.customer_feedback
                    WHERE id = ? AND user_id = ? AND kind = 'SUPPORT'
                    """, (row, index) -> row.getLong(1), thread, userId).stream().findFirst()
                    .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy cuộc trò chuyện."));
        }
        post(userId, null, Kind.SUPPORT, null, body, root);
    }

    public long pending() {
        return jdbc.queryForObject("SELECT COUNT_BIG(*) FROM dbo.customer_feedback WHERE handled = 0", Long.class);
    }

    public List<Entry> conversation(long feedbackId) {
        return jdbc.query("""
                SELECT recent.* FROM (
                SELECT TOP (80) f.id, f.body, f.reply, f.created_at, f.thread_id
                FROM dbo.customer_feedback origin JOIN dbo.customer_feedback f
                  ON f.id = COALESCE(origin.thread_id, origin.id) OR f.thread_id = COALESCE(origin.thread_id, origin.id)
                WHERE origin.id = ? AND origin.kind = 'SUPPORT'
                ORDER BY f.id DESC
                ) recent ORDER BY recent.id
                """, (row, index) -> new Entry(row.getLong("id"), Kind.SUPPORT, null, row.getString("body"),
                row.getString("reply"), row.getTimestamp("created_at").toLocalDateTime(),
                row.getObject("thread_id", Long.class)), feedbackId);
    }

    private void post(long userId, Long productId, Kind kind, Integer rating, String body, Long thread) {
        try {
            // A per-account row lock serializes the limit and insert in one SQL statement.
            int inserted = jdbc.update("""
                    INSERT INTO dbo.customer_feedback(user_id, product_id, kind, rating, body, thread_id)
                    SELECT u.id, ?, ?, ?, ?, ? FROM dbo.user_accounts u WITH (UPDLOCK, HOLDLOCK)
                    WHERE u.id = ? AND u.is_active = 1 AND u.role = 'CUSTOMER' AND (
                        SELECT COUNT(*) FROM dbo.customer_feedback f
                        WHERE f.user_id = u.id AND f.created_at >= DATEADD(hour, -1, SYSUTCDATETIME())
                    ) < 8
                    """, productId, kind.name(), rating, body.strip(), thread, userId);
            if (inserted == 0) throw new ResourceConflictException("Bạn đã gửi nhiều lần. Vui lòng thử lại sau.");
        } catch (DuplicateKeyException ex) {
            throw new ResourceConflictException("Bạn đã gửi đánh giá cho sản phẩm này.");
        }
    }

    public List<Work> queue(int page, Kind kind, Boolean handled, String query) {
        return jdbc.query("""
                SELECT f.id, f.kind, f.rating, f.body, f.reply, f.created_at,
                    p.name AS product, u.full_name AS customer, f.visible, f.handled, f.thread_id, last_order.id AS order_id
                FROM dbo.customer_feedback f JOIN dbo.user_accounts u ON u.id = f.user_id
                LEFT JOIN dbo.products p ON p.id = f.product_id
                OUTER APPLY (SELECT TOP (1) o.id FROM dbo.orders o WHERE o.user_id = u.id ORDER BY o.id DESC) last_order
                WHERE (? IS NULL OR f.kind = ?) AND (? IS NULL OR f.handled = ?)
                    AND (? = '' OR CHARINDEX(?, u.full_name COLLATE Latin1_General_100_CI_AI) > 0
                        OR CHARINDEX(?, f.body COLLATE Latin1_General_100_CI_AI) > 0)
                ORDER BY f.handled ASC, f.id DESC OFFSET ? ROWS FETCH NEXT 26 ROWS ONLY
                """, (row, index) -> new Work(row.getLong("id"), Kind.valueOf(row.getString("kind")),
                row.getObject("rating", Integer.class), row.getString("body"), row.getString("reply"),
                row.getTimestamp("created_at").toLocalDateTime(), row.getString("product"),
                row.getString("customer"), row.getBoolean("visible"), row.getBoolean("handled"),
                row.getObject("thread_id", Long.class), row.getObject("order_id", Long.class)),
                kind == null ? null : kind.name(), kind == null ? null : kind.name(), handled, handled, query, query, query, page * 25);
    }

    public void handle(long id, String reply, boolean publish) {
        String answer = reply == null || reply.isBlank() ? null : reply.strip();
        int updated = jdbc.update("""
                UPDATE dbo.customer_feedback SET
                    reply = ?, handled = 1, visible = CASE WHEN kind = 'SUPPORT' THEN 0 ELSE ? END
                WHERE id = ?
                """, answer, publish, id);
        if (updated == 0) throw new ResourceNotFoundException("Không tìm thấy phản hồi.");
    }
}
