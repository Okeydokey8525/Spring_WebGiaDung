package vn.homestore.api.identity;

import com.jayway.jsonpath.JsonPath;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;
import vn.homestore.api.common.web.RequestCorrelationFilter;
import vn.homestore.api.identity.domain.UserAccount;
import vn.homestore.api.identity.domain.UserRole;
import vn.homestore.api.identity.infrastructure.UserAccountRepository;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.not;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Signs in for real: the rules here depend on the account behind the session, which a mock user does not have. */
@SpringBootTest
@Transactional
class StaffIntegrationTests {

    private static final String STAFF = "/api/v1/admin/staff";
    private static final String GOODS = "/api/v1/admin/goods?tab=all&q=&page=0&size=1";
    private static final String ORDERS = "/api/v1/admin/orders/board";

    @Autowired private WebApplicationContext context;
    @Autowired private RequestCorrelationFilter correlationFilter;
    @Autowired private UserAccountRepository accounts;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private EntityManager entityManager;

    private final ObjectMapper json = JsonMapper.builder().build();
    private final String firstPassword = UUID.randomUUID().toString();
    private final String ownPassword = UUID.randomUUID().toString();
    private MockMvc mockMvc;
    private Long ownerId;
    private MockHttpSession owner;

    @BeforeEach
    void setUp() throws Exception {
        mockMvc = MockMvcBuilders.webAppContextSetup(context).addFilters(correlationFilter).apply(springSecurity()).build();
        ownerId = account("chu@example.com", UserRole.ADMIN);
        owner = signIn("chu@example.com", firstPassword);
    }

    @Test
    void shouldMakeNewStaffChooseAPasswordBeforeAnythingElse() throws Exception {
        String created = body(create("lan@example.com", false, "ORDERS", "CUSTOMERS").andExpect(status().isCreated())
                .andExpect(jsonPath("$.account.parts", contains("ORDERS", "CUSTOMERS")))
                .andExpect(jsonPath("$.account.waitingForFirstLogin").value(true)));
        String temporary = JsonPath.read(created, "$.temporaryPassword");

        MockHttpSession lan = signIn("lan@example.com", temporary);
        see(lan, "/api/v1/auth/me").andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("STAFF"))
                .andExpect(jsonPath("$.mustChangePassword").value(true));
        see(lan, ORDERS).andExpect(status().isForbidden());

        changePassword(lan, temporary, temporary).andExpect(status().isBadRequest());
        changePassword(lan, temporary, ownPassword).andExpect(status().isNoContent());
        see(lan, ORDERS).andExpect(status().isOk());
        see(lan, "/api/v1/auth/me").andExpect(jsonPath("$.mustChangePassword").value(false));
        see(owner, STAFF + "/" + JsonPath.<Integer>read(created, "$.account.id"))
                .andExpect(jsonPath("$.waitingForFirstLogin").value(false));
    }

    @Test
    void shouldKeepStaffOutOfOtherParts() throws Exception {
        MockHttpSession lan = staff("lan@example.com", "ORDERS", "CUSTOMERS");

        see(lan, "/api/v1/admin/customers").andExpect(status().isOk());
        see(lan, "/api/v1/admin/customers/buyers").andExpect(status().isOk());
        see(lan, STAFF).andExpect(status().isForbidden());
        see(lan, "/api/v1/admin/changes").andExpect(status().isForbidden());
        see(lan, "/api/v1/admin/shop").andExpect(status().isForbidden());
        send(lan, HttpMethod.POST, "/api/v1/admin/goods", Map.of()).andExpect(status().isForbidden());
    }

    /** 403 means the part is closed. Anything else means the request got through to the controller. */
    @ParameterizedTest
    @CsvSource({
            "GET, /orders/board, ORDERS", "PUT, /orders/0/status, ORDERS", "PUT, /orders/0/shipping-fee, ORDERS",
            "GET, /customers, CUSTOMERS", "GET, /customers/buyers, CUSTOMERS", "PUT, /customers/0/status, CUSTOMERS",
            "GET, /feedback, CUSTOMERS", "PUT, /feedback/0, CUSTOMERS",
            "POST, /goods, GOODS", "PUT, /goods/0, GOODS", "PUT, /goods/0/on-sale, GOODS",
            "GET, /products, GOODS", "POST, /products, GOODS", "GET, /attributes, GOODS", "POST, /brands, GOODS",
            "GET, /inventory/variants/0, GOODS", "POST, /inventory/variants/0/adjust, GOODS",
            "POST, /categories, CATEGORIES", "PUT, /categories/0/pictures, CATEGORIES", "PUT, /categories/0/specs, CATEGORIES",
            "GET, /articles, NEWS", "POST, /articles, NEWS", "DELETE, /articles/0, NEWS",
            "GET, /banners, BANNERS", "DELETE, /banners/0, BANNERS", "GET, /home, BANNERS", "PUT, /home, BANNERS",
            "GET, /promotions, PROMOTIONS", "GET, /promotions/slow-goods, PROMOTIONS", "DELETE, /promotions/0, PROMOTIONS",
            "GET, /sales, SALES",
            "POST, /images, GOODS CATEGORIES NEWS BANNERS",
            "GET, /shop, ''", "PUT, /shop, ''", "PUT, /shop/ordering, ''", "GET, /changes, ''",
            "GET, /staff, ''", "POST, /staff, ''", "PUT, /staff/0, ''", "PUT, /staff/0/status, ''", "POST, /staff/0/password, ''",
            "GET, /chua-co-trang-nay, ''"
    })
    void shouldOpenEachAddressOnlyToItsPart(String method, String path, String parts) throws Exception {
        List<String> open = List.of(parts.split(" "));
        for (String part : List.of("ORDERS", "CUSTOMERS", "GOODS", "CATEGORIES", "NEWS", "BANNERS", "PROMOTIONS", "SALES")) {
            int code = mockMvc.perform(request(HttpMethod.valueOf(method), "/api/v1/admin" + path).with(csrf())
                            .with(user("nv").authorities(Stream.of("ROLE_STAFF", "PART_" + part)
                                    .map(SimpleGrantedAuthority::new).toList()))
                            .contentType(MediaType.APPLICATION_JSON).content("{}"))
                    .andReturn().getResponse().getStatus();
            assertThat(code == 403).as("%s %s với %s trả %d", method, path, part, code).isEqualTo(!open.contains(part));
        }
    }

    @Test
    void shouldLetEveryStaffMemberReadTheListsFormsNeed() throws Exception {
        MockHttpSession tu = staff("tu@example.com", "NEWS");
        for (String list : List.of(GOODS, "/api/v1/admin/categories", "/api/v1/admin/brands")) {
            see(tu, list).andExpect(status().isOk());
        }
    }

    @Test
    void shouldApplyNewPartsToSomeoneAlreadySignedIn() throws Exception {
        MockHttpSession lan = staff("lan@example.com", "ORDERS");
        send(owner, HttpMethod.PUT, STAFF + "/" + idOf("lan@example.com"), access(false, "SALES")).andExpect(status().isOk());

        see(lan, ORDERS).andExpect(status().isForbidden());
        see(lan, "/api/v1/admin/sales").andExpect(status().isOk());
    }

    @Test
    void shouldEndTheSessionOfALockedAccountAtOnce() throws Exception {
        MockHttpSession lan = staff("lan@example.com", "ORDERS");
        lock(idOf("lan@example.com"), false).andExpect(status().isOk());

        see(lan, ORDERS).andExpect(status().isUnauthorized());
        assertThat(lan.isInvalid()).isTrue();
        login("lan@example.com", ownPassword).andExpect(status().isUnauthorized());

        lock(idOf("lan@example.com"), true).andExpect(status().isOk());
        login("lan@example.com", ownPassword).andExpect(status().isOk());
    }

    @Test
    void shouldEndTheSessionOfALockedCustomerAtOnce() throws Exception {
        Long id = account("khach@example.com", UserRole.CUSTOMER);
        MockHttpSession customer = signIn("khach@example.com", firstPassword);
        see(customer, "/api/v1/orders/my-orders").andExpect(status().isOk());

        send(owner, HttpMethod.PUT, "/api/v1/admin/customers/" + id + "/status", Map.of("active", false))
                .andExpect(status().isNoContent());
        see(customer, "/api/v1/orders/my-orders").andExpect(status().isUnauthorized());
    }

    @Test
    void shouldEndOtherSessionsWhenThePasswordChanges() throws Exception {
        MockHttpSession phone = signIn("chu@example.com", firstPassword);
        changePassword(owner, firstPassword, ownPassword).andExpect(status().isNoContent());

        see(owner, STAFF).andExpect(status().isOk());
        see(phone, STAFF).andExpect(status().isUnauthorized());
    }

    @Test
    void shouldGiveATemporaryPasswordToSomeoneWhoForgotTheirs() throws Exception {
        MockHttpSession lan = staff("lan@example.com", "ORDERS");
        for (int i = 0; i < 5; i++) {
            login("lan@example.com", "sai-mat-khau").andExpect(status().isUnauthorized());
        }
        login("lan@example.com", ownPassword).andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.detail", containsString("Đợi 15 phút")));

        String temporary = JsonPath.read(body(send(owner, HttpMethod.POST,
                STAFF + "/" + idOf("lan@example.com") + "/password", Map.of())), "$.temporaryPassword");
        see(lan, ORDERS).andExpect(status().isUnauthorized());
        login("lan@example.com", ownPassword).andExpect(status().isUnauthorized());
        login("lan@example.com", temporary).andExpect(status().isOk());
    }

    @Test
    void shouldNotLetAnOwnerShutThemselvesOut() throws Exception {
        String self = STAFF + "/" + ownerId;
        lock(ownerId, false).andExpect(status().isConflict());
        send(owner, HttpMethod.PUT, self, access(false, "ORDERS")).andExpect(status().isConflict());
        send(owner, HttpMethod.POST, self + "/password", Map.of()).andExpect(status().isConflict());
        send(owner, HttpMethod.PUT, "/api/v1/admin/customers/" + ownerId + "/status", Map.of("active", false))
                .andExpect(status().isNotFound());

        send(owner, HttpMethod.PUT, self, access(true)).andExpect(status().isOk())
                .andExpect(jsonPath("$.owner").value(true));
    }

    @Test
    void shouldManageAnotherOwner() throws Exception {
        Long second = account("chu2@example.com", UserRole.ADMIN);
        send(owner, HttpMethod.PUT, STAFF + "/" + second, access(false, "GOODS")).andExpect(status().isOk())
                .andExpect(jsonPath("$.owner").value(false)).andExpect(jsonPath("$.parts", contains("GOODS")));
        send(owner, HttpMethod.PUT, STAFF + "/" + second, access(true)).andExpect(status().isOk())
                .andExpect(jsonPath("$.owner").value(true)).andExpect(jsonPath("$.parts", hasSize(0)));
    }

    @Test
    void shouldExplainWhatIsWrongWithANewAccount() throws Exception {
        create("chu@example.com", false, "ORDERS").andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail", containsString("đã có tài khoản")));
        create("moi@example.com", false).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail", containsString("ít nhất một phần")));
        create("khong-phai-email", false, "ORDERS").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.email", containsString("Email chưa đúng")));
    }

    @Test
    void shouldKeepCustomersAndStaffInSeparateLists() throws Exception {
        Long customer = account("dao.thi@example.com", UserRole.CUSTOMER);
        see(owner, STAFF).andExpect(jsonPath("$[*].email", not(hasItem("dao.thi@example.com"))));
        see(owner, STAFF + "/" + customer).andExpect(status().isNotFound());
        see(owner, "/api/v1/admin/customers?q=dao.thi").andExpect(jsonPath("$.total").value(1))
                .andExpect(jsonPath("$.items[0].totalOrders").value(0));
        see(owner, "/api/v1/admin/customers?q=chu@example.com").andExpect(jsonPath("$.total").value(0));
        see(owner, "/api/v1/admin/customers?q=%25_").andExpect(jsonPath("$.total").value(0));
    }

    private Long account(String email, UserRole role) {
        return accounts.saveAndFlush(new UserAccount("Đào Thị Thử", email, passwordEncoder.encode(firstPassword), role)).getId();
    }

    private MockHttpSession staff(String email, String... parts) throws Exception {
        String temporary = JsonPath.read(body(create(email, false, parts)), "$.temporaryPassword");
        MockHttpSession session = signIn(email, temporary);
        changePassword(session, temporary, ownPassword).andExpect(status().isNoContent());
        return session;
    }

    private Long idOf(String email) {
        return accounts.findByEmail(email).orElseThrow().getId();
    }

    private ResultActions create(String email, boolean isOwner, String... parts) throws Exception {
        return send(owner, HttpMethod.POST, STAFF, Map.of("email", email, "access", access(isOwner, parts)));
    }

    private static Map<String, Object> access(boolean isOwner, String... parts) {
        return Map.of("fullName", "Lan", "owner", isOwner, "parts", List.of(parts));
    }

    private ResultActions lock(Long id, boolean active) throws Exception {
        return send(owner, HttpMethod.PUT, STAFF + "/" + id + "/status", Map.of("active", active));
    }

    private ResultActions changePassword(MockHttpSession session, String current, String next) throws Exception {
        return send(session, HttpMethod.PUT, "/api/v1/auth/password",
                Map.of("currentPassword", current, "newPassword", next, "confirmPassword", next));
    }

    private ResultActions login(String email, String password) throws Exception {
        return send(new MockHttpSession(), HttpMethod.POST, "/api/v1/auth/login", Map.of("email", email, "password", password));
    }

    private MockHttpSession signIn(String email, String password) throws Exception {
        return (MockHttpSession) login(email, password).andExpect(status().isOk()).andReturn().getRequest().getSession(false);
    }

    private ResultActions see(MockHttpSession session, String path) throws Exception {
        return mockMvc.perform(get(java.net.URI.create(path)).session(session));
    }

    private ResultActions send(MockHttpSession session, HttpMethod method, String path, Object body) throws Exception {
        ResultActions result = mockMvc.perform(request(method, path).session(session).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(body)));
        entityManager.flush();
        entityManager.clear();
        return result;
    }

    private static String body(ResultActions result) throws Exception {
        return result.andReturn().getResponse().getContentAsString(java.nio.charset.StandardCharsets.UTF_8);
    }
}
