package vn.homestore.api.identity;

import com.eatthepath.otp.TimeBasedOneTimePasswordGenerator;
import org.apache.commons.codec.binary.Base32;
import org.apache.commons.codec.digest.DigestUtils;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import vn.homestore.api.common.web.RequestCorrelationFilter;
import vn.homestore.api.identity.domain.UserAccount;
import vn.homestore.api.identity.domain.UserRole;
import vn.homestore.api.identity.infrastructure.SecurityEmailSender;
import vn.homestore.api.identity.infrastructure.UserAccountRepository;

import javax.crypto.spec.SecretKeySpec;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@Transactional
class MfaIntegrationTests {
    private static final String PASSWORD = UUID.randomUUID().toString();
    private static final String AUTH = "/api/v1/auth";
    private static final String MFA = AUTH + "/mfa";
    private static final String RESET = AUTH + "/login/mfa-reset";
    private static final String SECURITY_EMAIL = MFA + "/email";
    private static final TimeBasedOneTimePasswordGenerator OTP = new TimeBasedOneTimePasswordGenerator();
    private final JsonMapper json = JsonMapper.builder().build();

    @Autowired private WebApplicationContext context;
    @Autowired private RequestCorrelationFilter correlationFilter;
    @Autowired private UserAccountRepository accounts;
    @Autowired private PasswordEncoder passwords;
    @Autowired private JdbcTemplate jdbc;
    @MockitoBean private SecurityEmailSender emailSender;
    private MockMvc mvc;

    @DynamicPropertySource
    static void mfaKey(DynamicPropertyRegistry registry) {
        byte[] key = new byte[32];
        new SecureRandom().nextBytes(key);
        String encoded = Base64.getEncoder().encodeToString(key);
        registry.add("homestore.mfa.key", () -> encoded);
    }

    @BeforeEach
    void setUp() {
        mvc = MockMvcBuilders.webAppContextSetup(context).addFilters(correlationFilter).apply(springSecurity()).build();
    }

    @Test
    void ownerEnrollsAndMustVerifyBeforeAccessingAdmin() throws Exception {
        String email = account(UserRole.ADMIN);
        MockHttpSession old = session(login(email).andExpect(status().isOk()).andReturn());
        MockHttpSession setupSession = session(login(email).andExpect(status().isOk()).andReturn());
        getStatus(setupSession).andExpect(jsonPath("$.enabled").value(false));
        JsonNode setup = begin(setupSession);
        JsonNode backup = enable(setupSession, setup);
        assertThat(backup.size()).isEqualTo(8);
        getStatus(setupSession).andExpect(jsonPath("$.enabled").value(true))
                .andExpect(jsonPath("$.remainingRecoveryCodes").value(8));
        mvc.perform(get(AUTH + "/me").session(old)).andExpect(status().isUnauthorized());

        MockHttpSession pending = challenge(email);
        mvc.perform(get(AUTH + "/me").session(pending)).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/v1/admin/shop/policies").session(pending)).andExpect(status().isUnauthorized());
        mvc.perform(post(AUTH + "/login/verify").session(pending).contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("code", "123456"))))
                .andExpect(status().isForbidden());
        verify(pending, "not-a-factor").andExpect(status().isUnauthorized());
        String code = otp(setup, Instant.now().plusSeconds(30));
        verify(pending, code).andExpect(status().isOk()).andExpect(jsonPath("$.role").value("ADMIN"));
        mvc.perform(get("/api/v1/admin/shop/policies").session(pending)).andExpect(status().isOk());
        verify(challenge(email), code).andExpect(status().isUnauthorized());
    }

    @Test
    void staffCanRecoverOnceAndPairReplacementPhoneWithoutEscalatingAccess() throws Exception {
        String email = account(UserRole.STAFF);
        MockHttpSession original = session(login(email).andExpect(status().isOk()).andReturn());
        JsonNode firstSetup = begin(original);
        JsonNode firstCodes = enable(original, firstSetup);
        setVerifiedEmail(email);

        MockHttpSession recovery = challenge(email);
        String usedCode = firstCodes.get(0).asString();
        verify(recovery, usedCode).andExpect(status().isOk()).andExpect(jsonPath("$.role").value("STAFF"));
        assertThat(mailEvents(email)).containsExactly("BACKUP_USED");
        getStatus(recovery).andExpect(jsonPath("$.remainingRecoveryCodes").value(7))
                .andExpect(jsonPath("$.needsCurrentCode").value(false));
        mvc.perform(get(AUTH + "/me").session(original)).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/v1/admin/shop/policies").session(recovery)).andExpect(status().isForbidden());
        verify(challenge(email), usedCode).andExpect(status().isUnauthorized());

        JsonNode replacement = begin(recovery);
        assertThat(replacement.get("manualKey").asString()).isNotEqualTo(firstSetup.get("manualKey").asString());
        assertThat(enable(recovery, replacement).size()).isEqualTo(8);
        verify(challenge(email), firstCodes.get(1).asString()).andExpect(status().isUnauthorized());
        verify(challenge(email), otp(replacement, Instant.now().plusSeconds(30)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.role").value("STAFF"));
        assertThat(mailEvents(email)).containsExactly("BACKUP_USED");
    }

    @Test
    void customerCannotUseStaffEnrollmentEndpoints() throws Exception {
        MockHttpSession customer = session(login(account(UserRole.CUSTOMER)).andExpect(status().isOk()).andReturn());
        mvc.perform(get(MFA).session(customer)).andExpect(status().isForbidden());
        postWithCsrf(MFA + "/setup", customer, Map.of("password", PASSWORD)).andExpect(status().isForbidden());
        postWithCsrf(MFA + "/enable", customer, Map.of("id", UUID.randomUUID(), "code", "123456"))
                .andExpect(status().isForbidden());
        postWithCsrf(RESET + "/setup", customer, Map.of("code", "000000")).andExpect(status().isUnauthorized());
        mvc.perform(get(SECURITY_EMAIL).session(customer)).andExpect(status().isForbidden());
        postWithCsrf(SECURITY_EMAIL + "/start", customer, Map.of()).andExpect(status().isForbidden());
    }

    @Test
    void confirmsOwnershipOfTheExistingEmailOnlyAfterMfaAndMailboxProof() throws Exception {
        String email = account(UserRole.ADMIN);
        var session = session(login(email).andExpect(status().isOk()).andReturn());
        when(emailSender.ready()).thenReturn(true);
        postWithCsrf(SECURITY_EMAIL + "/start", session, Map.of()).andExpect(status().isBadRequest());
        enable(session, begin(session));
        mvc.perform(post(SECURITY_EMAIL + "/start").session(session)).andExpect(status().isForbidden());
        postWithCsrf(SECURITY_EMAIL + "/start", session, Map.of("email", "other@example.test"))
                .andExpect(status().isOk()).andExpect(header().string("Cache-Control", "no-store"))
                .andExpect(jsonPath("$.email").value(email)).andExpect(jsonPath("$.verifiedAt").isEmpty())
                .andExpect(jsonPath("$.code").doesNotExist());

        var captured = ArgumentCaptor.forClass(String.class);
        org.mockito.Mockito.verify(emailSender).sendVerification(eq(email), captured.capture());
        String pin = captured.getValue();
        String differentPin = pin.startsWith("0") ? "1" + pin.substring(1) : "0" + pin.substring(1);
        postWithCsrf(SECURITY_EMAIL + "/confirm", session, Map.of("code", differentPin)).andExpect(status().isBadRequest());
        postWithCsrf(SECURITY_EMAIL + "/confirm", session, Map.of("code", pin))
                .andExpect(status().isOk()).andExpect(jsonPath("$.verifiedAt").isString());
        postWithCsrf(SECURITY_EMAIL + "/confirm", session, Map.of("code", pin)).andExpect(status().isBadRequest());
        assertThat(mailEvents(email)).isEmpty();
    }

    @Test
    void verifiedResetRequiresPasswordAndNewFactorThenRevokesOldAccess() throws Exception {
        String email = account(UserRole.ADMIN);
        MockHttpSession original = session(login(email).andExpect(status().isOk()).andReturn());
        JsonNode originalSetup = begin(original);
        JsonNode oldCodes = enable(original, originalSetup);
        setVerifiedEmail(email);

        String code = approvedReset(email, "QA-verified", 15);
        assertThat(mailEvents(email)).containsExactly("RESET_ISSUED");
        mvc.perform(get(AUTH + "/me").session(original)).andExpect(status().isUnauthorized());
        postWithCsrf(RESET + "/setup", new MockHttpSession(), Map.of("code", code)).andExpect(status().isUnauthorized());
        MockHttpSession pending = challenge(email);
        mvc.perform(post(RESET + "/setup").session(pending).contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("code", code))))
                .andExpect(status().isForbidden());

        var setup = read(postWithCsrf(RESET + "/setup", pending, Map.of("code", code.toLowerCase(Locale.ROOT)))
                .andExpect(status().isOk()).andExpect(header().string("Cache-Control", "no-store")));
        mvc.perform(get("/api/v1/admin/shop/policies").session(pending)).andExpect(status().isUnauthorized());
        var newFactor = Map.of("id", setup.get("id").asString(), "code", otp(setup, Instant.now()));
        postWithCsrf(RESET + "/confirm", challenge(email), newFactor).andExpect(status().isBadRequest());
        postWithCsrf(RESET + "/confirm", pending, Map.of("id", UUID.randomUUID(), "code", "123456"))
                .andExpect(status().isBadRequest());
        postWithCsrf(RESET + "/confirm", pending, newFactor).andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", "no-store"))
                .andExpect(jsonPath("$.recoveryCodes.length()").value(8));

        mvc.perform(get(AUTH + "/me").session(pending)).andExpect(status().isUnauthorized());
        postWithCsrf(RESET + "/setup", challenge(email), Map.of("code", code)).andExpect(status().isUnauthorized());
        verify(challenge(email), oldCodes.get(0).asString()).andExpect(status().isUnauthorized());
        MockHttpSession newSession = challenge(email);
        verify(newSession, otp(setup, Instant.now().plusSeconds(30))).andExpect(status().isOk());
        getStatus(newSession).andExpect(jsonPath("$.resetHistory[0].reference").value("QA-verified"))
                .andExpect(jsonPath("$.resetHistory[0].state").value("COMPLETED"))
                .andExpect(jsonPath("$.resetHistory[0].completedAt").isString())
                .andExpect(jsonPath("$.resetHistory[0].codeDigest").doesNotExist());
        assertThat(mailEvents(email)).containsExactly("RESET_ISSUED", "RESET_COMPLETED");
    }

    @Test
    void expiredOrOtherAccountApprovalDoesNotAllowReset() throws Exception {
        String owner = account(UserRole.ADMIN);
        String staff = account(UserRole.STAFF);
        for (String email : new String[] {owner, staff}) {
            var session = session(login(email).andExpect(status().isOk()).andReturn());
            enable(session, begin(session));
        }

        String expired = approvedReset(owner, "QA-expired", -1);
        postWithCsrf(RESET + "/setup", challenge(owner), Map.of("code", expired)).andExpect(status().isUnauthorized());
        String ownerCode = approvedReset(owner, "QA-reissued", 15);
        postWithCsrf(RESET + "/setup", challenge(staff), Map.of("code", ownerCode)).andExpect(status().isUnauthorized());
        var oldSession = challenge(owner);
        var oldSetup = read(postWithCsrf(RESET + "/setup", oldSession, Map.of("code", ownerCode)).andExpect(status().isOk()));

        approvedReset(owner, "QA-current", 15);
        postWithCsrf(RESET + "/confirm", oldSession,
                Map.of("id", oldSetup.get("id").asString(), "code", otp(oldSetup, Instant.now())))
                .andExpect(status().isUnauthorized());
        assertThat(mailEvents(owner)).isEmpty();
        assertThat(mailEvents(staff)).isEmpty();
    }

    private void setVerifiedEmail(String email) {
        jdbc.update("INSERT INTO dbo.staff_security_email (user_id, email) SELECT id, email FROM dbo.user_accounts WHERE email = ?", email);
    }

    private java.util.List<String> mailEvents(String email) {
        return jdbc.queryForList("SELECT event_kind FROM dbo.staff_security_mail WHERE recipient = ? ORDER BY id", String.class, email);
    }

    private String approvedReset(String email, String reference, int minutesUntilExpiry) {
        var account = accounts.lockAccountByEmail(email).orElseThrow();
        account.revokeSessions();
        accounts.flush();
        byte[] value = new byte[24];
        new SecureRandom().nextBytes(value);
        String code = HexFormat.of().withUpperCase().formatHex(value);
        jdbc.update("""
                INSERT INTO dbo.staff_mfa_reset (user_id, credentials_version, code_digest, case_ref, verifier_ref,
                    verification_method, issued_by, issued_at, expires_at)
                VALUES (?, ?, ?, ?, 'QA', 'IN_PERSON', ORIGINAL_LOGIN(), SYSUTCDATETIME(), DATEADD(MINUTE, ?, SYSUTCDATETIME()))
                """, account.getId(), account.getCredentialsVersion(), DigestUtils.sha256(code), reference, minutesUntilExpiry);
        return code;
    }

    private JsonNode read(ResultActions result) throws Exception {
        return json.readTree(result.andReturn().getResponse().getContentAsByteArray());
    }

    private String account(UserRole role) {
        String email = UUID.randomUUID() + "@example.test";
        return accounts.saveAndFlush(new UserAccount("QA", email, passwords.encode(PASSWORD), role)).getEmail();
    }

    private ResultActions login(String email) throws Exception {
        return postWithCsrf(AUTH + "/login", new MockHttpSession(), Map.of("email", email, "password", PASSWORD));
    }

    private MockHttpSession challenge(String email) throws Exception {
        return session(login(email).andExpect(status().isAccepted()).andExpect(jsonPath("$.mfaRequired").value(true))
                .andReturn());
    }

    private ResultActions getStatus(MockHttpSession session) throws Exception {
        return mvc.perform(get(MFA).session(session)).andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", "no-store"));
    }

    private JsonNode begin(MockHttpSession session) throws Exception {
        var result = postWithCsrf(MFA + "/setup", session, Map.of("password", PASSWORD)).andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", "no-store")).andReturn();
        JsonNode setup = json.readTree(result.getResponse().getContentAsByteArray());
        assertThat(setup.get("qrDataUrl").asString().startsWith("data:image/png;base64,")).isTrue();
        return setup;
    }

    private JsonNode enable(MockHttpSession session, JsonNode setup) throws Exception {
        return json.readTree(postWithCsrf(MFA + "/enable", session,
                Map.of("id", setup.get("id").asString(), "code", otp(setup, Instant.now())))
                .andExpect(status().isOk()).andExpect(header().string("Cache-Control", "no-store"))
                .andReturn().getResponse().getContentAsByteArray()).get("recoveryCodes");
    }

    private ResultActions verify(MockHttpSession session, String code) throws Exception {
        return postWithCsrf(AUTH + "/login/verify", session, Map.of("code", code));
    }

    private ResultActions postWithCsrf(String endpoint, MockHttpSession session, Map<String, ?> body) throws Exception {
        return mvc.perform(post(endpoint).session(session).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(body)));
    }

    private String otp(JsonNode setup, Instant time) throws Exception {
        var key = new SecretKeySpec(new Base32().decode(setup.get("manualKey").asString()), "HmacSHA1");
        return OTP.generateOneTimePasswordString(key, time, Locale.ROOT);
    }

    private MockHttpSession session(MvcResult result) {
        return (MockHttpSession) result.getRequest().getSession(false);
    }
}
