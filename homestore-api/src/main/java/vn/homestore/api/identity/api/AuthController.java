package vn.homestore.api.identity.api;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.rememberme.TokenBasedRememberMeServices;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import vn.homestore.api.common.error.AuthenticationFailedException;
import vn.homestore.api.identity.application.AuthService;
import vn.homestore.api.identity.application.MfaService;
import vn.homestore.api.identity.security.AccountUserDetailsService;
import vn.homestore.api.identity.security.AuthenticatedSession;
import vn.homestore.api.identity.security.LoginLimiter;
import vn.homestore.api.common.web.PublicRequestLimits;
import vn.homestore.api.identity.security.SignedInUser;
import vn.homestore.api.identity.domain.UserRole;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {
    private static final String PENDING_LOGIN = AuthController.class.getName();

    private final AuthService authService;
    private final AuthenticationManager authenticationManager;
    private final AuthenticatedSession sessions;
    private final MfaService mfa;
    private final AccountUserDetailsService userDetailsService;
    private final LoginLimiter loginLimiter;
    private final PublicRequestLimits limits;
    private final TokenBasedRememberMeServices customerRememberMe;

    public AuthController(
            AuthService authService,
            AuthenticationManager authenticationManager,
            AuthenticatedSession sessions,
            MfaService mfa,
            AccountUserDetailsService userDetailsService,
            LoginLimiter loginLimiter,
            PublicRequestLimits limits,
            TokenBasedRememberMeServices customerRememberMe
    ) {
        this.authService = authService;
        this.authenticationManager = authenticationManager;
        this.sessions = sessions;
        this.mfa = mfa;
        this.userDetailsService = userDetailsService;
        this.loginLimiter = loginLimiter;
        this.limits = limits;
        this.customerRememberMe = customerRememberMe;
    }

    @GetMapping("/csrf")
    public CsrfToken csrf(CsrfToken csrfToken) {
        return csrfToken;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public AuthUserResponse register(@Valid @RequestBody RegisterRequest request, HttpServletRequest httpRequest) {
        limits.use("register-network", httpRequest.getRemoteAddr(), 60);
        return authService.register(request);
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(
            @Valid @RequestBody LoginRequest request,
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse
    ) {
        String email = AuthService.normalizeEmail(request.email());
        limits.use("login-network", httpRequest.getRemoteAddr(), 240);
        var previousSession = httpRequest.getSession(false);
        if (previousSession != null) previousSession.removeAttribute(PENDING_LOGIN);
        loginLimiter.startAttempt(email);

        try {
            Authentication authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(email, request.password())
            );

            loginLimiter.forget(email);
            SignedInUser principal = (SignedInUser) authentication.getPrincipal();
            if (principal.mfaEnabled()) {
                sessions.clear(httpRequest, httpResponse);
                customerRememberMe.loginFail(httpRequest, httpResponse);
                var session = httpRequest.getSession(true);
                httpRequest.changeSessionId();
                session.setAttribute(PENDING_LOGIN,
                        new PendingLogin(principal.accountId(), principal.credentialsVersion(), Instant.now().plusSeconds(300), null));
                return ResponseEntity.accepted().cacheControl(CacheControl.noStore()).body(new MfaChallenge(true));
            }
            sessions.signIn(authentication, httpRequest, httpResponse);

            AuthUserResponse user = authService.getCurrentUser(authentication.getName());
            if (Boolean.TRUE.equals(request.remember()) && user.role() == UserRole.CUSTOMER && !user.mustChangePassword()) {
                customerRememberMe.loginSuccess(httpRequest, httpResponse, authentication);
            } else {
                customerRememberMe.loginFail(httpRequest, httpResponse);
            }
            return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(user);
        } catch (AuthenticationException ex) {
            SecurityContextHolder.clearContext();
            throw new AuthenticationFailedException("Email hoặc mật khẩu không đúng.");
        }
    }

    @PostMapping("/login/verify")
    public ResponseEntity<AuthUserResponse> verifyLogin(@Valid @RequestBody VerificationCode request,
            HttpServletRequest httpRequest, HttpServletResponse httpResponse) {
        limits.use("mfa-login-network", httpRequest.getRemoteAddr(), 240);
        var session = loginSession(httpRequest);
        synchronized (session) {
            var pending = pendingLogin(session);
            var verified = mfa.verify(pending.accountId(), pending.version(), request.code().strip());
            session.removeAttribute(PENDING_LOGIN);
            SignedInUser user = userDetailsService.loadUserByUsername(verified.email());
            if (!user.isEnabled() || user.credentialsVersion() != verified.version()) throw MfaService.signInAgain();
            sessions.signIn(UsernamePasswordAuthenticationToken.authenticated(user, null, user.getAuthorities()),
                    httpRequest, httpResponse);
            sessions.verifyRecently(user, httpRequest);
            return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(authService.getCurrentUser(verified.email()));
        }
    }

    @PostMapping("/login/mfa-reset/setup")
    public ResponseEntity<MfaService.Setup> beginMfaReset(@Valid @RequestBody ResetCode input, HttpServletRequest request) {
        limits.use("mfa-reset-network", request.getRemoteAddr(), 120);
        var session = loginSession(request);
        synchronized (session) {
            var pending = pendingLogin(session);
            var started = mfa.beginReset(pending.accountId(), pending.version(), pending.expiresAt(), input.code());
            session.setAttribute(PENDING_LOGIN,
                    new PendingLogin(pending.accountId(), pending.version(), pending.expiresAt(), started.pending()));
            return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(started.response());
        }
    }

    @PostMapping("/login/mfa-reset/confirm")
    public ResponseEntity<ResetResult> completeMfaReset(@Valid @RequestBody ResetConfirmation input, HttpServletRequest request) {
        limits.use("mfa-reset-network", request.getRemoteAddr(), 120);
        var session = loginSession(request);
        synchronized (session) {
            var pending = pendingLogin(session);
            var backup = mfa.completeReset(pending.accountId(), pending.version(), pending.reset(), input.id(), input.code());
            session.removeAttribute(PENDING_LOGIN);
            return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(new ResetResult(backup));
        }
    }

    private static HttpSession loginSession(HttpServletRequest request) {
        var session = request.getSession(false);
        if (session == null) throw MfaService.signInAgain();
        return session;
    }

    private static PendingLogin pendingLogin(HttpSession session) {
        if (session.getAttribute(PENDING_LOGIN) instanceof PendingLogin pending && pending.expiresAt().isAfter(Instant.now())) {
            return pending;
        }
        session.removeAttribute(PENDING_LOGIN);
        throw MfaService.signInAgain();
    }

    public record VerificationCode(@NotBlank @Size(max = 40) String code) {}
    public record ResetCode(@NotBlank @Size(max = 48) String code) {}
    public record ResetConfirmation(@NotNull UUID id, @NotBlank @Pattern(regexp = "[0-9]{6}") String code) {}
    public record ResetResult(List<String> recoveryCodes) {}
    public record MfaChallenge(boolean mfaRequired) {}
    private record PendingLogin(long accountId, int version, Instant expiresAt, MfaService.PendingReset reset) {}

    @GetMapping("/me")
    public AuthUserResponse me(Authentication authentication) {
        return authService.getCurrentUser(authentication.getName());
    }

    @PutMapping("/profile")
    public AuthUserResponse updateProfile(@Valid @RequestBody UpdateProfileRequest request, Authentication authentication) {
        return authService.updateProfile(authentication.getName(), request);
    }

    /** Every other session of this account ends; the one that changed the password goes on. */
    @PutMapping("/password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void changePassword(
            @Valid @RequestBody ChangePasswordRequest request,
            Authentication authentication,
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse
    ) {
        authService.changePassword(authentication.getName(), request);
        SignedInUser user = userDetailsService.loadUserByUsername(authentication.getName());
        sessions.signIn(UsernamePasswordAuthenticationToken.authenticated(user, null, user.getAuthorities()),
                httpRequest, httpResponse);
    }
}
