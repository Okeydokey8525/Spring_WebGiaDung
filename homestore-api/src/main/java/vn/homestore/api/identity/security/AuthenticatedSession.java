package vn.homestore.api.identity.security;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.session.SessionAuthenticationStrategy;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.stereotype.Component;

import java.time.Instant;

@Component
public class AuthenticatedSession {
    private static final String PROOF = AuthenticatedSession.class.getName();
    private final SecurityContextRepository contexts;
    private final SessionAuthenticationStrategy strategy;

    private record Proof(long accountId, int version, Instant expiresAt) {}

    public AuthenticatedSession(SecurityContextRepository contexts, SessionAuthenticationStrategy strategy) {
        this.contexts = contexts;
        this.strategy = strategy;
    }

    public void signIn(Authentication authentication, HttpServletRequest request, HttpServletResponse response) {
        strategy.onAuthentication(authentication, request, response);
        var context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(authentication);
        SecurityContextHolder.setContext(context);
        contexts.saveContext(context, request, response);
    }

    public void clear(HttpServletRequest request, HttpServletResponse response) {
        var context = SecurityContextHolder.createEmptyContext();
        SecurityContextHolder.setContext(context);
        contexts.saveContext(context, request, response);
        var session = request.getSession(false);
        if (session != null) session.removeAttribute(PROOF);
    }

    public void verifyRecently(SignedInUser user, HttpServletRequest request) {
        request.getSession().setAttribute(PROOF, new Proof(user.accountId(), user.credentialsVersion(), Instant.now().plusSeconds(300)));
    }

    public boolean recentlyVerified(SignedInUser user, HttpServletRequest request) {
        var session = request.getSession(false);
        return session != null && session.getAttribute(PROOF) instanceof Proof proof
                && proof.accountId() == user.accountId() && proof.version() == user.credentialsVersion()
                && proof.expiresAt().isAfter(Instant.now());
    }
}
