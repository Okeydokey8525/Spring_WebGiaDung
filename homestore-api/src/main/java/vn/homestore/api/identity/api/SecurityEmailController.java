package vn.homestore.api.identity.api;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import vn.homestore.api.common.web.PublicRequestLimits;
import vn.homestore.api.identity.application.SecurityEmailVerification;
import vn.homestore.api.identity.security.AuthenticatedSession;
import vn.homestore.api.identity.security.SignedInUser;

@RestController
@RequestMapping("/api/v1/auth/mfa/email")
public class SecurityEmailController {
    private static final String PENDING = SecurityEmailController.class.getName();
    private final SecurityEmailVerification verification;
    private final AuthenticatedSession sessions;
    private final PublicRequestLimits limits;

    public SecurityEmailController(SecurityEmailVerification verification, AuthenticatedSession sessions, PublicRequestLimits limits) {
        this.verification = verification;
        this.sessions = sessions;
        this.limits = limits;
    }

    @GetMapping
    public ResponseEntity<SecurityEmailVerification.Status> status(@AuthenticationPrincipal SignedInUser user, HttpServletRequest request) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .body(verification.status(user, sessions.recentlyVerified(user, request)));
    }

    @PostMapping("/start")
    public ResponseEntity<SecurityEmailVerification.Status> start(@AuthenticationPrincipal SignedInUser user, HttpServletRequest request) {
        limits.use("security-email-network", request.getRemoteAddr(), 120);
        var session = request.getSession();
        synchronized (session) {
            var pending = verification.start(user, sessions.recentlyVerified(user, request));
            session.setAttribute(PENDING, pending);
        }
        return status(user, request);
    }

    @PostMapping("/confirm")
    public ResponseEntity<SecurityEmailVerification.Status> confirm(@AuthenticationPrincipal SignedInUser user,
            @Valid @RequestBody Code input, HttpServletRequest request) {
        limits.use("security-email-network", request.getRemoteAddr(), 120);
        var session = request.getSession();
        synchronized (session) {
            verification.confirm(user, (SecurityEmailVerification.Pending) session.getAttribute(PENDING), input.code());
            session.removeAttribute(PENDING);
        }
        return status(user, request);
    }

    @PostMapping("/test")
    public ResponseEntity<Queued> sendTest(@AuthenticationPrincipal SignedInUser user, HttpServletRequest request) {
        limits.use("security-email-network", request.getRemoteAddr(), 120);
        verification.sendTest(user);
        return ResponseEntity.accepted().cacheControl(CacheControl.noStore()).body(new Queued(true));
    }

    public record Code(@NotBlank @Pattern(regexp = "[0-9]{8}") String code) {}
    public record Queued(boolean queued) {}
}
