package vn.homestore.api.order.infrastructure;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;
import vn.homestore.api.common.text.PhoneNumbers;
import vn.homestore.api.common.text.SearchText;
import vn.homestore.api.order.api.OrderBoardResponse;
import vn.homestore.api.order.api.OrderBoardResponse.Stage;
import vn.homestore.api.order.api.PackageWeightResponse;
import vn.homestore.api.order.api.ShipmentDetails;
import vn.homestore.api.order.application.OrderTab;
import vn.homestore.api.order.domain.PaymentMethod;
import vn.homestore.api.order.domain.OrderSource;
import vn.homestore.api.order.domain.PaymentStatus;
import vn.homestore.api.order.domain.ShippingCarrier;

import java.sql.Timestamp;
import java.util.List;
import java.util.stream.Stream;

/** The shop's order list, sorted by what has to be done rather than by status. */
@Repository
public class OrderBoardRepository {

    private static final int MAX_WORDS = 8;

    private static final String FOUND = """
            WITH found AS (
                SELECT o.id, o.order_number, o.customer_name, o.customer_phone, o.shipping_ward, o.shipping_province,
                       o.payment_method, o.payment_status, o.total_amount, o.shipping_fee_confirmed, o.created_at, o.source,
                       o.shipping_carrier, o.shipping_carrier_name, o.tracking_code, o.shipment_revision, o.shipment_batch,
                       CASE WHEN o.order_status = 'PENDING' THEN 'CALL'
                            WHEN o.order_status IN ('CONFIRMED', 'PROCESSING') THEN 'SEND'
                            WHEN o.order_status = 'SHIPPED' THEN 'SHIPPING'
                            WHEN o.order_status = 'DELIVERED' THEN 'DONE'
                            WHEN f.order_id IS NOT NULL AND f.inspected_at IS NULL THEN 'RETURNING'
                            WHEN o.payment_status = 'PAID' THEN 'REFUND'
                            ELSE 'CANCELLED' END AS stage
                FROM dbo.orders o
                LEFT JOIN dbo.order_failed_deliveries f ON f.order_id = o.id
                WHERE 1 = 1
            """;

    /** Accents are ignored. The collation keeps đ apart from d, hence REPLACE. */
    private static final String HAS_WORD = """
             AND (REPLACE(REPLACE(o.customer_name COLLATE Latin1_General_100_BIN2, N'đ', N'd'), N'Đ', N'D')
                      COLLATE Latin1_General_100_CI_AI LIKE :%1$s
                  OR o.customer_phone LIKE :%1$s
                  OR o.order_number LIKE :%1$s
                  OR o.tracking_code LIKE :%1$s)
            """;

    private final NamedParameterJdbcTemplate jdbc;

    public OrderBoardRepository(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public OrderBoardResponse find(String query, OrderTab tab, int page, int size) {
        MapSqlParameterSource params = new MapSqlParameterSource();
        String found = FOUND + matching(query, params) + ")\n";

        OrderBoardResponse.Counts counts = jdbc.queryForObject(found + """
                SELECT COUNT(CASE WHEN stage = 'CALL' THEN 1 END) AS call_back,
                       COUNT(CASE WHEN stage = 'SEND' THEN 1 END) AS send,
                       COUNT(CASE WHEN stage = 'REFUND' THEN 1 END) AS refund,
                       COUNT(CASE WHEN stage = 'SHIPPING' THEN 1 END) AS shipping,
                       COUNT(CASE WHEN stage = 'RETURNING' THEN 1 END) AS returning,
                       COUNT(CASE WHEN stage = 'DONE' THEN 1 END) AS done,
                       COUNT(CASE WHEN stage = 'CANCELLED' THEN 1 END) AS cancelled
                FROM found
                """, params, (row, index) -> new OrderBoardResponse.Counts(
                row.getLong("call_back"), row.getLong("send"), row.getLong("refund"),
                row.getLong("shipping"), row.getLong("returning"), row.getLong("done"), row.getLong("cancelled")));

        String chosen = switch (tab) {
            case TODO -> " WHERE stage IN ('CALL', 'SEND', 'RETURNING', 'REFUND')";
            case SEND -> " WHERE stage = 'SEND'";
            case SHIPPING -> " WHERE stage = 'SHIPPING'";
            case RETURNING -> " WHERE stage = 'RETURNING'";
            case DONE -> " WHERE stage = 'DONE'";
            case CANCELLED -> " WHERE stage IN ('CANCELLED', 'REFUND')";
            case ALL -> "";
        };
        long total = switch (tab) {
            case TODO -> counts.call() + counts.send() + counts.returning() + counts.refund();
            case SEND -> counts.send();
            case SHIPPING -> counts.shipping();
            case RETURNING -> counts.returning();
            case DONE -> counts.done();
            case CANCELLED -> counts.cancelled() + counts.refund();
            case ALL -> counts.call() + counts.send() + counts.refund() + counts.shipping() + counts.done()
                    + counts.cancelled() + counts.returning();
        };
        // Unfinished work: whoever has waited longest comes first. Everything else: newest first.
        String order = switch (tab) {
            case TODO -> "CASE stage WHEN 'CALL' THEN 1 WHEN 'SEND' THEN 2 WHEN 'RETURNING' THEN 3 ELSE 4 END, created_at, id";
            case SEND, SHIPPING, RETURNING -> "created_at, id";
            default -> "created_at DESC, id DESC";
        };

        params.addValue("offset", (long) page * size).addValue("size", size);
        List<OrderBoardResponse.Row> rows = jdbc.query(found + """
                , chosen AS (
                    SELECT *, ROW_NUMBER() OVER (ORDER BY %s) AS place FROM found%s
                )
                SELECT c.*, goods.names, picture.thumbnail_url
                FROM chosen c
                OUTER APPLY (
                    SELECT STRING_AGG(CONCAT(CAST(i.product_name AS NVARCHAR(MAX)), N' ×', i.quantity), N', ')
                               WITHIN GROUP (ORDER BY i.id) AS names
                    FROM dbo.order_items i WHERE i.order_id = c.id
                ) goods
                OUTER APPLY (
                    SELECT TOP 1 i.thumbnail_url FROM dbo.order_items i
                    WHERE i.order_id = c.id AND i.thumbnail_url IS NOT NULL ORDER BY i.id
                ) picture
                WHERE c.place > :offset AND c.place <= :offset + :size
                ORDER BY c.place
                """.formatted(order, chosen), params, (row, index) -> new OrderBoardResponse.Row(
                row.getLong("id"), row.getString("order_number"), Stage.valueOf(row.getString("stage")),
                row.getString("customer_name"), row.getString("customer_phone"),
                row.getString("shipping_ward"), row.getString("shipping_province"),
                PaymentMethod.valueOf(row.getString("payment_method")),
                PaymentStatus.valueOf(row.getString("payment_status")),
                row.getBigDecimal("total_amount"), row.getBoolean("shipping_fee_confirmed"),
                row.getObject("created_at", Timestamp.class).toLocalDateTime(),
                row.getString("names"), row.getString("thumbnail_url"),
                new ShipmentDetails(row.getString("shipping_carrier") == null ? null
                        : ShippingCarrier.valueOf(row.getString("shipping_carrier")),
                        row.getString("shipping_carrier_name"), row.getString("tracking_code"),
                        row.getInt("shipment_revision"), row.getString("shipment_batch")),
                OrderSource.valueOf(row.getString("source"))));
        return new OrderBoardResponse(rows, total, counts);
    }

    public PackageWeightResponse weigh(Long orderId) {
        MapSqlParameterSource params = new MapSqlParameterSource("orderId", orderId);
        Long grams = jdbc.queryForObject("""
                SELECT COALESCE(SUM(CAST(p.weight_grams AS BIGINT) * i.quantity), 0)
                FROM dbo.order_items i JOIN dbo.products p ON p.id = i.product_id
                WHERE i.order_id = :orderId
                """, params, Long.class);
        List<String> notWeighed = jdbc.queryForList("""
                SELECT i.product_name
                FROM dbo.order_items i JOIN dbo.products p ON p.id = i.product_id
                WHERE i.order_id = :orderId AND p.weight_grams IS NULL
                GROUP BY i.product_name ORDER BY MIN(i.id)
                """, params, String.class);
        return new PackageWeightResponse(grams == null ? 0 : grams, notWeighed);
    }

    /** Conditions on orders "o", one for each word of the query; empty when there is nothing to look for. */
    static String matching(String query, MapSqlParameterSource params) {
        StringBuilder conditions = new StringBuilder();
        for (String word : words(query)) {
            String parameter = "word" + params.getValues().size();
            params.addValue(parameter, "%" + word + "%");
            conditions.append(HAS_WORD.formatted(parameter));
        }
        return conditions.toString();
    }

    /** Only letters and digits are left, so there is no LIKE wildcard to escape. */
    private static List<String> words(String query) {
        if (query == null) {
            return List.of();
        }
        String phone = PhoneNumbers.normalize(query);
        if (PhoneNumbers.isValid(phone) && query.matches("[\\d\\s.+()-]+")) {
            return List.of(phone);
        }
        return Stream.of(SearchText.removeAccents(SearchText.normalize(query)).split("[^\\p{L}\\p{N}]+"))
                .filter(word -> !word.isEmpty())
                .limit(MAX_WORDS)
                .toList();
    }
}
