package vn.homestore.api.identity.infrastructure;

import jakarta.mail.internet.AddressException;
import jakarta.mail.internet.InternetAddress;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailPreparationException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Component;
import vn.homestore.api.common.mail.OrderNotificationMailbox;
import vn.homestore.api.order.infrastructure.OrderEmailTemplate;
import vn.homestore.api.order.infrastructure.OrderEmailDetails;

import java.nio.charset.StandardCharsets;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.Locale;

@Component
public class SecurityEmailSender {
    private static final DateTimeFormatter TIME = DateTimeFormatter.ofPattern("HH:mm 'ngày' dd/MM/uuuu", Locale.ROOT)
            .withZone(ZoneId.of("Asia/Ho_Chi_Minh"));

    private final JavaMailSender mail;
    private final String from;
    private final boolean ready;
    private final OrderNotificationMailbox mailbox;
    private final OrderEmailTemplate orderEmail;
    private final OrderEmailDetails orderDetails;

    public SecurityEmailSender(ObjectProvider<JavaMailSender> mailProvider,
                               @Value("${homestore.security-mail.enabled:false}") boolean enabled,
                               @Value("${homestore.security-mail.from:}") String from,
                               @Value("${spring.mail.host:}") String host,
                               @Value("${spring.mail.properties[mail.smtp.starttls.required]:true}") boolean tls,
                               OrderNotificationMailbox mailbox, OrderEmailTemplate orderEmail, OrderEmailDetails orderDetails) {
        this.mail = enabled ? mailProvider.getIfAvailable() : null;
        this.from = from.strip();
        this.mailbox = mailbox;
        this.orderEmail = orderEmail;
        this.orderDetails = orderDetails;
        boolean loopback = "127.0.0.1".equals(host) || "::1".equals(host) || "localhost".equalsIgnoreCase(host);
        this.ready = mail != null && !host.isBlank() && (tls || loopback) && singleAddress(this.from);
        if (enabled && !ready) LoggerFactory.getLogger(getClass()).warn("Security email configuration is incomplete");
    }

    public boolean ready() {
        return ready;
    }

    public void sendVerification(String recipient, String code) {
        send(recipient, "[Gia Dụng Trâm Ank] Xác minh địa chỉ nhận thông báo",
                "Mã xác minh địa chỉ email là %s.\nMã có hiệu lực 10 phút. Nhập mã ở trang Xác thực hai lớp anh/chị đang mở.\n"
                        .formatted(code) + "Nếu không yêu cầu xác minh, anh/chị có thể bỏ qua thư này.");
    }

    public void sendNotice(SecurityMailRepository.Notice notice) {
        if (notice.event() == SecurityMailRepository.Event.ORDER_PLACED) {
            if (notice.smtpMailbox() && !notice.recipient().equals(mailbox.recipient())) {
                throw new MailPreparationException("The queued order notification mailbox is no longer configured");
            }
            sendOrder(notice, false);
            return;
        }
        if (notice.event() == SecurityMailRepository.Event.ORDER_RECEIVED) {
            sendOrder(notice, true);
            return;
        }
        if (notice.event() == SecurityMailRepository.Event.TEST_ALERT) {
            send(notice.recipient(), "[Gia Dụng Trâm Ank] Thử nhận cảnh báo bảo mật",
                    "Đây là thư thử gửi từ trang quản trị. Thư xác nhận rằng kênh email đã hoạt động.");
            return;
        }
        String event = switch (notice.event()) {
            case RESET_ISSUED -> "Đã cấp mã đặt lại xác thực hai lớp";
            case RESET_COMPLETED -> "Đã khôi phục tài khoản quản trị";
            case BACKUP_USED -> "Đã đăng nhập bằng mã dự phòng";
            case ORDER_PLACED, ORDER_RECEIVED, TEST_ALERT -> throw new IllegalArgumentException("Notice handled separately");
        };
        String text = "Tài khoản cửa hàng của anh/chị có hoạt động bảo mật vào %s (giờ Việt Nam).\n%s.\n\n"
                .formatted(TIME.format(notice.occurredAt()), event)
                + "Nếu anh/chị không thực hiện hoặc không yêu cầu việc này, hãy liên hệ ngay người vận hành cửa hàng qua kênh liên hệ đã biết.";
        send(notice.recipient(), "[Gia Dụng Trâm Ank] " + event, text);
    }

    private void sendOrder(SecurityMailRepository.Notice notice, boolean toCustomer) {
        if (!ready || !singleAddress(notice.recipient())) {
            throw new MailPreparationException("Order email cannot be prepared");
        }
        var rendered = orderEmail.render(toCustomer, notice.orderNumber(), notice.occurredAt(), orderDetails.load(notice.orderId()));
        mail.send(message -> {
            var helper = new MimeMessageHelper(message, MimeMessageHelper.MULTIPART_MODE_MIXED, StandardCharsets.UTF_8.name());
            helper.setFrom(from, OrderEmailTemplate.BRAND);
            helper.setTo(notice.recipient());
            helper.setSubject(rendered.subject());
            helper.setText(rendered.plain(), rendered.html());
        });
    }

    private void send(String recipient, String subject, String body) {
        if (!ready || !singleAddress(recipient)) throw new MailPreparationException("Security email cannot be prepared");
        var message = new SimpleMailMessage();
        message.setFrom(from);
        message.setTo(recipient);
        message.setSubject(subject);
        message.setText(body);
        mail.send(message);
    }

    private static boolean singleAddress(String value) {
        try {
            var address = new InternetAddress(value, true);
            return !address.isGroup() && address.getPersonal() == null && value.equals(address.getAddress());
        } catch (AddressException e) {
            return false;
        }
    }
}
