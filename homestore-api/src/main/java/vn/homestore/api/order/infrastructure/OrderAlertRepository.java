package vn.homestore.api.order.infrastructure;

import jakarta.mail.internet.AddressException;
import jakarta.mail.internet.InternetAddress;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import vn.homestore.api.common.mail.OrderNotificationMailbox;
import vn.homestore.api.common.web.PublicRequestLimits;

import java.util.Locale;

@Repository
public class OrderAlertRepository {
    public record Pending(long count, Long latestId, String latestNumber) {}

    private final JdbcTemplate jdbc;
    private final String recipient;
    private final OrderNotificationMailbox mailbox;
    private final boolean customerEmailEnabled;
    private final PublicRequestLimits mailLimits;

    public OrderAlertRepository(JdbcTemplate jdbc, @Value("${homestore.order-notice.recipient:}") String recipient,
                                OrderNotificationMailbox mailbox,
                                @Value("${homestore.order-notice.customer-email:false}") boolean customerEmailEnabled,
                                PublicRequestLimits mailLimits) {
        this.jdbc = jdbc;
        this.recipient = recipient.strip().toLowerCase(Locale.ROOT);
        this.mailbox = mailbox;
        this.customerEmailEnabled = customerEmailEnabled;
        this.mailLimits = mailLimits;
    }

    public void enqueueCustomerReceipt(long id, String number, String email) {
        if (!customerEmailEnabled || email == null || !singleMailbox(email)
                || !mailLimits.tryUse("order-receipt-email", email.toLowerCase(Locale.ROOT), 5)) {
            return;
        }
        jdbc.update("""
                INSERT INTO dbo.staff_security_mail (recipient, event_kind, occurred_at, order_id, order_number)
                VALUES (?, 'ORDER_RECEIVED', SYSUTCDATETIME(), ?, ?)
                """, email, id, number);
    }

    private static boolean singleMailbox(String email) {
        try {
            var address = new InternetAddress(email, true);
            address.validate();
            return !address.isGroup() && address.getPersonal() == null && email.equals(address.getAddress());
        } catch (AddressException invalid) {
            return false;
        }
    }

    public void enqueue(long id, String number) {
        if (!mailbox.recipient().isEmpty()) {
            jdbc.update("""
                    INSERT INTO dbo.staff_security_mail (recipient, event_kind, occurred_at, order_id, order_number)
                    VALUES (?, 'ORDER_PLACED', SYSUTCDATETIME(), ?, ?)
                    """, mailbox.recipient(), id, number);
            return;
        }
        jdbc.update("""
                INSERT INTO dbo.staff_security_mail (user_id, recipient, event_kind, occurred_at, order_id, order_number)
                SELECT u.id, v.email, 'ORDER_PLACED', SYSUTCDATETIME(), ?, ?
                FROM dbo.staff_security_email v JOIN dbo.user_accounts u ON u.id = v.user_id AND u.email = v.email
                WHERE u.is_active = 1 AND u.must_change_password = 0 AND u.mfa_secret IS NOT NULL
                  AND ((? = '' AND u.role = 'ADMIN') OR (? = v.email AND (u.role = 'ADMIN' OR (
                       u.role = 'STAFF' AND EXISTS (SELECT 1 FROM dbo.staff_parts part WHERE part.user_id = u.id AND part.part = 'ORDERS')
                  ))))
                """, id, number, recipient, recipient);
    }

    public Pending pending() {
        return jdbc.query("""
                SELECT TOP (1) id, order_number, COUNT_BIG(*) OVER () AS pending_count
                FROM dbo.orders WHERE source = 'WEB' AND order_status = 'PENDING' ORDER BY id DESC
                """, (row, ignored) -> new Pending(row.getLong("pending_count"), row.getLong("id"), row.getString("order_number")))
                .stream().findFirst().orElse(new Pending(0, null, null));
    }
}
