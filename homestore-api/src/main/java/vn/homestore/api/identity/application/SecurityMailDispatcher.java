package vn.homestore.api.identity.application;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Configuration;
import org.springframework.mail.MailException;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;
import vn.homestore.api.identity.infrastructure.SecurityEmailSender;
import vn.homestore.api.identity.infrastructure.SecurityMailRepository;

@Configuration(proxyBeanMethods = false)
@EnableScheduling
@ConditionalOnProperty(name = "homestore.security-mail.enabled", havingValue = "true")
public class SecurityMailDispatcher {
    private static final Logger LOG = LoggerFactory.getLogger(SecurityMailDispatcher.class);
    private final SecurityMailRepository outbox;
    private final SecurityEmailSender sender;

    public SecurityMailDispatcher(SecurityMailRepository outbox, SecurityEmailSender sender) {
        this.outbox = outbox;
        this.sender = sender;
    }

    @Scheduled(fixedDelay = 5_000)
    public void deliver() {
        if (!sender.ready()) return;
        for (int i = 0; i < 10; i++) {
            var notice = outbox.claim().orElse(null);
            if (notice == null) return;
            try {
                sender.sendNotice(notice);
                outbox.markSent(notice);
            } catch (MailException failure) {
                int delay = Math.min(1800, 30 << Math.min(6, notice.attempts() - 1));
                outbox.retryLater(notice, delay);
                LOG.warn("Security email event id={} deferred after attempt {}; {}",
                        notice.id(), notice.attempts(), failure.getClass().getSimpleName());
            }
        }
    }
}
