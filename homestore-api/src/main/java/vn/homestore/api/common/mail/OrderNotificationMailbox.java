package vn.homestore.api.common.mail;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.util.Locale;

@Component
public class OrderNotificationMailbox {
    private final String recipient;

    public OrderNotificationMailbox(
            @Value("${homestore.order-notice.smtp-mailbox:false}") boolean useSmtpMailbox,
            @Value("${homestore.order-notice.recipient:}") String staffRecipient,
            @Value("${homestore.security-mail.enabled:false}") boolean mailEnabled,
            @Value("${homestore.security-mail.from:}") String from,
            @Value("${spring.mail.host:}") String host,
            @Value("${spring.mail.username:}") String username,
            @Value("${spring.mail.properties[mail.smtp.auth]:true}") boolean authenticated,
            @Value("${spring.mail.properties[mail.smtp.starttls.required]:true}") boolean tlsRequired,
            @Value("${spring.mail.properties[mail.smtp.ssl.checkserveridentity]:true}") boolean tlsIdentityChecked) {
        if (!useSmtpMailbox) {
            recipient = "";
            return;
        }
        String mailbox = username.strip().toLowerCase(Locale.ROOT);
        if (!staffRecipient.isBlank() || !mailEnabled || !authenticated || !tlsRequired || !tlsIdentityChecked
                || !"smtp.gmail.com".equalsIgnoreCase(host) || !mailbox.matches("[a-z0-9][a-z0-9.]*@gmail\\.com")
                || !mailbox.equalsIgnoreCase(from.strip())) {
            throw new IllegalStateException("Order notification mailbox requires authenticated Gmail SMTP from the same address");
        }
        recipient = mailbox;
    }

    public String recipient() {
        return recipient;
    }
}
