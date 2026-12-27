package vn.homestore.api.identity.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.Optional;

/**
 * Makes locking an account, changing its password and changing its parts work at once, not at the next sign-in.
 * Not a bean: Spring Boot would also register it outside the security chain.
 */
class ActiveAccountFilter extends OncePerRequestFilter {

    private final AccountUserDetailsService userDetailsService;

    ActiveAccountFilter(AccountUserDetailsService userDetailsService) {
        this.userDetailsService = userDetailsService;
    }

    /** Pictures are public and a page asks for dozens of them. */
    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return request.getRequestURI().startsWith("/api/v1/images/");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        Optional<SignedInUser> signedIn = SignedInUser.current();
        if (signedIn.isPresent()) {
            // A new context: the one in the session must keep the version it was signed in with.
            SecurityContext context = SecurityContextHolder.createEmptyContext();
            userDetailsService.refresh(signedIn.get()).ifPresentOrElse(
                    user -> context.setAuthentication(
                            UsernamePasswordAuthenticationToken.authenticated(user, null, user.getAuthorities())),
                    () -> endSession(request));
            SecurityContextHolder.setContext(context);
        }
        chain.doFilter(request, response);
    }

    private static void endSession(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        if (session != null) {
            session.invalidate();
        }
    }
}
