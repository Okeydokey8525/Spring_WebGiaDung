package vn.homestore.api.identity.api;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import vn.homestore.api.identity.application.MfaService;
import vn.homestore.api.identity.security.AccountUserDetailsService;
import vn.homestore.api.identity.security.AuthenticatedSession;
import vn.homestore.api.identity.security.SignedInUser;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/auth/mfa")
public class MfaController {
    private static final String PENDING_SETUP = MfaController.class.getName();
    private final MfaService mfa;
    private final AuthenticatedSession sessions;
    private final AccountUserDetailsService users;

    public MfaController(MfaService mfa, AuthenticatedSession sessions, AccountUserDetailsService users) {
        this.mfa = mfa;
        this.sessions = sessions;
        this.users = users;
    }

    @GetMapping
    public ResponseEntity<Overview> status(@AuthenticationPrincipal SignedInUser user, HttpServletRequest request) {
        var status = mfa.status(user);
        boolean needsCode = status.enabled() && !sessions.recentlyVerified(user, request);
        return privateResponse(new Overview(status.available(), status.enabled(), status.remainingRecoveryCodes(), needsCode,
                status.resetHistory()));
    }

    @PostMapping("/setup")
    public ResponseEntity<MfaService.Setup> begin(@AuthenticationPrincipal SignedInUser user,
            @Valid @RequestBody StartRequest input, HttpServletRequest request) {
        var setup = mfa.begin(user, input.password(), input.currentCode(), sessions.recentlyVerified(user, request));
        request.getSession().setAttribute(PENDING_SETUP, setup.pending());
        return privateResponse(setup.response());
    }

    @PostMapping("/enable")
    public ResponseEntity<RecoveryCodes> enable(@AuthenticationPrincipal SignedInUser user,
            @Valid @RequestBody EnableRequest input, HttpServletRequest request, HttpServletResponse response) {
        var session = request.getSession(false);
        var pending = session == null ? null : (MfaService.PendingSetup) session.getAttribute(PENDING_SETUP);
        var enabled = mfa.enable(user, pending, input.id(), input.code());
        session.removeAttribute(PENDING_SETUP);
        var current = users.loadUserByUsername(user.getUsername());
        if (current.isEnabled() && current.credentialsVersion() == enabled.version()) {
            sessions.signIn(UsernamePasswordAuthenticationToken.authenticated(current, null, current.getAuthorities()),
                    request, response);
            sessions.verifyRecently(current, request);
        } else {
            sessions.clear(request, response);
        }
        return privateResponse(new RecoveryCodes(enabled.recoveryCodes()));
    }

    private static <T> ResponseEntity<T> privateResponse(T value) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(value);
    }

    public record Overview(boolean available, boolean enabled, int remainingRecoveryCodes, boolean needsCurrentCode,
                           List<MfaService.ResetEvent> resetHistory) {}
    public record StartRequest(@NotBlank @Size(max = 72) String password,
                               @Pattern(regexp = "[0-9]{6}") String currentCode) {}
    public record EnableRequest(@NotNull UUID id, @NotBlank @Pattern(regexp = "[0-9]{6}") String code) {}
    public record RecoveryCodes(List<String> recoveryCodes) {}
}
