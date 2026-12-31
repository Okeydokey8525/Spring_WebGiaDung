package vn.homestore.api.identity.security;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.ProviderManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.factory.PasswordEncoderFactories;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.AnonymousAuthenticationFilter;
import org.springframework.security.web.authentication.logout.HttpStatusReturningLogoutSuccessHandler;
import org.springframework.security.web.authentication.rememberme.TokenBasedRememberMeServices;
import org.springframework.security.web.authentication.session.ChangeSessionIdAuthenticationStrategy;
import org.springframework.security.web.authentication.session.CompositeSessionAuthenticationStrategy;
import org.springframework.security.web.authentication.session.SessionAuthenticationStrategy;
import org.springframework.security.web.context.DelegatingSecurityContextRepository;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.RequestAttributeSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CsrfAuthenticationStrategy;
import org.springframework.security.web.csrf.CsrfTokenRepository;
import org.springframework.security.web.csrf.HttpSessionCsrfTokenRepository;
import vn.homestore.api.identity.domain.StaffPart;
import vn.homestore.api.identity.domain.UserRole;

import java.util.List;
import java.util.UUID;
import java.util.stream.Stream;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    @Bean
    public PasswordEncoder passwordEncoder() {
        return PasswordEncoderFactories.createDelegatingPasswordEncoder();
    }

    @Bean
    public AuthenticationManager authenticationManager(
            UserDetailsService userDetailsService,
            PasswordEncoder passwordEncoder
    ) {
        DaoAuthenticationProvider provider = new DaoAuthenticationProvider(userDetailsService);
        provider.setPasswordEncoder(passwordEncoder);
        return new ProviderManager(provider);
    }

    @Bean
    public SecurityContextRepository securityContextRepository() {
        return new DelegatingSecurityContextRepository(
                new RequestAttributeSecurityContextRepository(),
                new HttpSessionSecurityContextRepository()
        );
    }

    @Bean
    public CsrfTokenRepository csrfTokenRepository() {
        return new HttpSessionCsrfTokenRepository();
    }

    @Bean
    public TokenBasedRememberMeServices customerRememberMe(
            AccountUserDetailsService userDetailsService,
            @Value("${homestore.auth.remember-key:}") String configuredKey) {
        String key = configuredKey.isBlank() ? UUID.randomUUID().toString() : configuredKey;
        TokenBasedRememberMeServices services = new TokenBasedRememberMeServices(key, email -> {
            var user = userDetailsService.loadUserByUsername(email);
            if (!user.isEnabled() || user.getAuthorities().stream().noneMatch(role ->
                    role.getAuthority().equals("ROLE_" + UserRole.CUSTOMER.name()))) {
                throw new UsernameNotFoundException("Account is not eligible for customer remember-me");
            }
            return user;
        }, TokenBasedRememberMeServices.RememberMeTokenAlgorithm.SHA256);
        services.setMatchingAlgorithm(TokenBasedRememberMeServices.RememberMeTokenAlgorithm.SHA256);
        services.setCookieName("homestore-remember");
        services.setCookieCustomizer(cookie -> cookie.setAttribute("SameSite", "Lax"));
        services.setAlwaysRemember(true);
        return services;
    }

    @Bean
    public SessionAuthenticationStrategy sessionAuthenticationStrategy(
            CsrfTokenRepository csrfTokenRepository
    ) {
        return new CompositeSessionAuthenticationStrategy(List.of(
                new ChangeSessionIdAuthenticationStrategy(),
                new CsrfAuthenticationStrategy(csrfTokenRepository)
        ));
    }

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            SecurityContextRepository securityContextRepository,
            CsrfTokenRepository csrfTokenRepository,
            SessionAuthenticationStrategy sessionAuthenticationStrategy,
            ApiAuthenticationEntryPoint authenticationEntryPoint,
            ApiAccessDeniedHandler accessDeniedHandler,
            AccountUserDetailsService userDetailsService,
            TokenBasedRememberMeServices customerRememberMe
    ) throws Exception {
        http
                .csrf(csrf -> csrf.csrfTokenRepository(csrfTokenRepository))
                .securityContext(securityContext -> securityContext
                        .securityContextRepository(securityContextRepository)
                        .requireExplicitSave(true))
                .sessionManagement(session -> session
                        .sessionCreationPolicy(SessionCreationPolicy.IF_REQUIRED)
                        .sessionAuthenticationStrategy(sessionAuthenticationStrategy))
                .rememberMe(remember -> remember.key(customerRememberMe.getKey())
                        .rememberMeServices(customerRememberMe))
                .addFilterBefore(new ActiveAccountFilter(userDetailsService), AnonymousAuthenticationFilter.class)
                .authorizeHttpRequests(authorize -> authorize
                        .requestMatchers("/actuator/health").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/v1/auth/csrf").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/v1/auth/register", "/api/v1/auth/login", "/api/v1/auth/login/verify",
                                "/api/v1/auth/login/mfa-reset/setup", "/api/v1/auth/login/mfa-reset/confirm").permitAll()
                        .requestMatchers("/api/v1/auth/mfa", "/api/v1/auth/mfa/**")
                                .hasAnyRole(UserRole.ADMIN.name(), UserRole.STAFF.name())
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/v1/categories/**",
                                "/api/v1/brands/**",
                                "/api/v1/products",
                                "/api/v1/products/**",
                                "/api/v1/search/trending",
                                "/api/v1/merchant/products",
                                "/api/v1/images/*",
                                "/api/v1/banners",
                                "/api/v1/home",
                                "/api/v1/promotions",
                                "/api/v1/articles",
                                "/api/v1/articles/*",
                                "/api/v1/news", "/api/v1/news/top",
                                "/api/v1/shop",
                                "/api/v1/shop/transfer-image/*",
                                "/api/v1/shop/policies",
                                "/api/v1/checkout/item"
                        ).permitAll()
                        .requestMatchers("/api/v1/cart", "/api/v1/cart/**").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/v1/products/*/views",
                                "/api/v1/articles/*/views", "/api/v1/search/events").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/v1/products/*/feedback").hasRole(UserRole.CUSTOMER.name())
                        .requestMatchers("/api/v1/support").hasRole(UserRole.CUSTOMER.name())
                        .requestMatchers(HttpMethod.POST, "/api/v1/checkout").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/v1/orders/lookup").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/v1/orders/**").authenticated()
                        .requestMatchers("/api/v1/admin/goods/warehouse/suppliers", "/api/v1/admin/goods/warehouse/suppliers/**",
                                "/api/v1/admin/goods/warehouse/receipt-batches", "/api/v1/admin/goods/warehouse/stock-counts",
                                "/api/v1/admin/goods/warehouse/stock-counts/**")
                                .hasAnyAuthority(ownerOr(StaffPart.GOODS))
                        .requestMatchers("/api/v1/admin/goods/receipts", "/api/v1/admin/goods/receipts/**", "/api/v1/admin/goods/warehouse",
                                "/api/v1/admin/goods/warehouse/**", "/api/v1/admin/goods/google")
                                .hasAnyAuthority(ownerOr(StaffPart.GOODS))
                        // The forms of several parts read these lists. They hold names, prices and stock, no cost price.
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/v1/admin/goods/**",
                                "/api/v1/admin/categories/**",
                                "/api/v1/admin/brands/**"
                        ).hasAnyRole(UserRole.ADMIN.name(), UserRole.STAFF.name())
                        .requestMatchers("/api/v1/admin/images").hasAnyAuthority(ownerOr(
                                StaffPart.GOODS, StaffPart.CATEGORIES, StaffPart.NEWS, StaffPart.BANNERS))
                        .requestMatchers(HttpMethod.GET, "/api/v1/admin/orders/packing", "/api/v1/admin/orders/*/shipment")
                                .hasAnyAuthority(ownerOr(StaffPart.ORDERS))
                        .requestMatchers(HttpMethod.PUT, "/api/v1/admin/orders/shipments")
                                .hasAnyAuthority(ownerOr(StaffPart.ORDERS))
                        .requestMatchers("/api/v1/admin/orders/*/returns", "/api/v1/admin/orders/*/returns/**")
                                .hasAnyAuthority(ownerOr(StaffPart.ORDERS))
                        .requestMatchers("/api/v1/admin/orders/*/failed-delivery",
                                "/api/v1/admin/orders/*/failed-delivery/**")
                        .hasAnyAuthority(ownerOr(StaffPart.ORDERS))
                        .requestMatchers("/api/v1/admin/orders/reconciliation", "/api/v1/admin/orders/reconciliation/**")
                                .hasAnyAuthority(ownerOr(StaffPart.ORDERS))
                        .requestMatchers("/api/v1/admin/orders/manual", "/api/v1/admin/orders/manual/**")
                                .hasAnyAuthority(ownerOr(StaffPart.ORDERS))
                        .requestMatchers("/api/v1/admin/orders/**").hasAnyAuthority(ownerOr(StaffPart.ORDERS))
                        .requestMatchers("/api/v1/admin/customers/**").hasAnyAuthority(ownerOr(StaffPart.CUSTOMERS))
                        .requestMatchers("/api/v1/admin/feedback", "/api/v1/admin/feedback/**")
                                .hasAnyAuthority(ownerOr(StaffPart.CUSTOMERS))
                        .requestMatchers(
                                "/api/v1/admin/goods/**",
                                "/api/v1/admin/products/**",
                                "/api/v1/admin/attributes/**",
                                "/api/v1/admin/brands/**",
                                "/api/v1/admin/inventory/**"
                        ).hasAnyAuthority(ownerOr(StaffPart.GOODS))
                        .requestMatchers("/api/v1/admin/categories/**").hasAnyAuthority(ownerOr(StaffPart.CATEGORIES))
                        .requestMatchers(HttpMethod.PUT, "/api/v1/admin/articles/*/visibility")
                                .hasAnyAuthority(ownerOr(StaffPart.NEWS))
                        .requestMatchers("/api/v1/admin/articles/**").hasAnyAuthority(ownerOr(StaffPart.NEWS))
                        .requestMatchers("/api/v1/admin/banners/**", "/api/v1/admin/home", "/api/v1/admin/home/**")
                                .hasAnyAuthority(ownerOr(StaffPart.BANNERS))
                        .requestMatchers("/api/v1/admin/promotions/**").hasAnyAuthority(ownerOr(StaffPart.PROMOTIONS))
                        .requestMatchers("/api/v1/admin/sales", "/api/v1/admin/sales/search").hasAnyAuthority(ownerOr(StaffPart.SALES))
                        // Shop details, accounts, the change log and anything new: owners only.
                        .requestMatchers(HttpMethod.POST, "/api/v1/admin/shop/transfer-image")
                                .hasRole(UserRole.ADMIN.name())
                        .requestMatchers("/api/v1/admin/shop/policies", "/api/v1/admin/shop/policies/*")
                                .hasRole(UserRole.ADMIN.name())
                        .requestMatchers("/api/v1/admin/**").hasRole(UserRole.ADMIN.name())
                        .requestMatchers("/api/v1/auth/me").authenticated()
                        .requestMatchers(HttpMethod.PUT, "/api/v1/auth/profile", "/api/v1/auth/password").authenticated()
                        .anyRequest().denyAll())
                .exceptionHandling(exceptions -> exceptions
                        .authenticationEntryPoint(authenticationEntryPoint)
                        .accessDeniedHandler(accessDeniedHandler))
                .requestCache(cache -> cache.disable())
                .formLogin(form -> form.disable())
                .httpBasic(basic -> basic.disable())
                .logout(logout -> logout
                        .logoutUrl("/api/v1/auth/logout")
                        .logoutSuccessHandler(new HttpStatusReturningLogoutSuccessHandler(HttpStatus.NO_CONTENT))
                        .invalidateHttpSession(true)
                        .clearAuthentication(true));

        return http.build();
    }

    private static String[] ownerOr(StaffPart... parts) {
        return Stream.concat(Stream.of("ROLE_" + UserRole.ADMIN), Stream.of(parts).map(StaffPart::authority))
                .toArray(String[]::new);
    }
}
