package vn.homestore.api.shop;

import com.jayway.jsonpath.JsonPath;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;
import vn.homestore.api.catalog.category.domain.Category;
import vn.homestore.api.catalog.category.infrastructure.CategoryRepository;
import vn.homestore.api.common.web.RequestCorrelationFilter;
import vn.homestore.api.identity.domain.UserAccount;
import vn.homestore.api.identity.domain.UserRole;
import vn.homestore.api.shop.application.ShopSettingsService;

import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@Transactional
@WithMockUser(username = "chu-shop", roles = "ADMIN")
class ShopChangesAndBuyersTests {

    private static final String CHANGES = "/api/v1/admin/changes";
    private static final String BUYERS = "/api/v1/admin/customers/buyers";
    /** Not used by other data in the test database. */
    private static final String PHONE = "0399000111";
    private static final String OTHER_PHONE = "0399000222";

    @Autowired private WebApplicationContext context;
    @Autowired private RequestCorrelationFilter correlationFilter;
    @Autowired private CategoryRepository categoryRepository;
    @Autowired private ShopSettingsService shopSettingsService;
    @Autowired private EntityManager entityManager;

    private final ObjectMapper json = JsonMapper.builder().build();
    private MockMvc mockMvc;
    private Long categoryId;
    private int goodsId;
    private int kindId;

    @BeforeEach
    void setUp() throws Exception {
        mockMvc = MockMvcBuilders.webAppContextSetup(context).addFilters(correlationFilter).apply(springSecurity()).build();
        shopSettingsService.switchOrdering(true);
        categoryId = categoryRepository.saveAndFlush(new Category("Nhật ký", "nhat-ky-thu")).getId();
        String created = body(send(HttpMethod.POST, "/api/v1/admin/goods", goods(kind(null, 100_000, 10, null)))
                .andExpect(status().isCreated()));
        goodsId = JsonPath.read(created, "$.id");
        kindId = JsonPath.read(created, "$.kinds[0].id");
    }

    @Test
    void shouldWriteDownWhoChangedPriceAndStock() throws Exception {
        long before = total("");
        send(HttpMethod.PUT, "/api/v1/admin/goods/" + goodsId, goods(kind(kindId, 90_000, 25, 10))).andExpect(status().isOk());

        see(CHANGES).andExpect(jsonPath("$.total").value(before + 2));
        see(CHANGES + "?kind=PRICE").andExpect(jsonPath("$.items[0].subject").value("Ấm thử nhật ký"))
                .andExpect(jsonPath("$.items[0].actorName").value("chu-shop"))
                .andExpect(jsonPath("$.items[0].targetId").value(goodsId))
                .andExpect(jsonPath("$.items[0].oldValue").value(100_000))
                .andExpect(jsonPath("$.items[0].newValue").value(90_000));
        see(CHANGES + "?kind=STOCK").andExpect(jsonPath("$.items[0].oldValue").value(10))
                .andExpect(jsonPath("$.items[0].newValue").value(25));
    }

    @Test
    void shouldNotWriteDownASaveThatChangedNeither() throws Exception {
        long before = total("");
        send(HttpMethod.PUT, "/api/v1/admin/goods/" + goodsId, goods(kind(kindId, 100_000, 10, 10))).andExpect(status().isOk());
        see(CHANGES).andExpect(jsonPath("$.total").value(before));
    }

    @Test
    void shouldWriteDownStockTypedOnTheInventoryApi() throws Exception {
        send(HttpMethod.POST, "/api/v1/admin/inventory/variants/" + kindId + "/adjust", Map.of("delta", -4)).andExpect(status().isOk());
        see(CHANGES + "?kind=STOCK").andExpect(jsonPath("$.items[0].oldValue").value(10))
                .andExpect(jsonPath("$.items[0].newValue").value(6));
    }

    @Test
    void shouldWriteDownACancelledOrderButNotTheStockItReturns() throws Exception {
        int order = order(PHONE, "Trần Thị Đào", 2);
        long stock = total("?kind=STOCK");
        send(HttpMethod.PUT, "/api/v1/admin/orders/" + order + "/status", Map.of("orderStatus", "CANCELLED"))
                .andExpect(status().isOk());

        see(CHANGES).andExpect(jsonPath("$.items[0].kind").value("ORDER_CANCELLED"))
                .andExpect(jsonPath("$.items[0].subject", containsString("Trần Thị Đào")))
                .andExpect(jsonPath("$.items[0].targetId").value(order));
        see(CHANGES + "?kind=STOCK").andExpect(jsonPath("$.total").value(stock));
    }

    @Test
    void shouldWriteDownEveryStepOfAPromotion() throws Exception {
        Map<String, Object> promotion = Map.of(
                "name", "Đợt thử", "startsOn", LocalDate.now().toString(), "endsOn", LocalDate.now().plusDays(2).toString(),
                "prices", List.of(Map.of("variantId", kindId, "price", 80_000)));
        int id = JsonPath.read(body(send(HttpMethod.POST, "/api/v1/admin/promotions", promotion)), "$.id");
        send(HttpMethod.PUT, "/api/v1/admin/promotions/" + id, promotion).andExpect(status().isOk());
        send(HttpMethod.DELETE, "/api/v1/admin/promotions/" + id, Map.of());

        see(CHANGES + "?kind=PROMOTION&size=3").andExpect(jsonPath("$.items[*].subject", contains(
                "Xóa đợt giảm giá “Đợt thử”", "Sửa đợt giảm giá “Đợt thử”", "Thêm đợt giảm giá “Đợt thử”")));
    }

    @Test
    void shouldGroupBuyersByPhone() throws Exception {
        order(PHONE, "Trần Thị Đào", 2);
        int cancelled = order(PHONE, "Đào", 1);
        order(OTHER_PHONE, "Trần Thị Đào", 1);
        send(HttpMethod.PUT, "/api/v1/admin/orders/" + cancelled + "/status", Map.of("orderStatus", "CANCELLED"))
                .andExpect(status().isOk());

        see(BUYERS + "?q=" + PHONE).andExpect(jsonPath("$.total").value(1))
                .andExpect(jsonPath("$.items[0].phone").value(PHONE))
                .andExpect(jsonPath("$.items[0].name").value("Đào"))
                .andExpect(jsonPath("$.items[0].ward").value("Xã Thử"))
                .andExpect(jsonPath("$.items[0].orders").value(2))
                .andExpect(jsonPath("$.items[0].cancelled").value(1))
                .andExpect(jsonPath("$.items[0].spent").value(200_000))
                .andExpect(jsonPath("$.items[0].accountEmail").isEmpty());
        see(BUYERS + "?q=0399000").andExpect(jsonPath("$.total").value(2))
                .andExpect(jsonPath("$.items[*].phone", contains(OTHER_PHONE, PHONE)));
        see(BUYERS + "?q=0399000&page=1&size=1").andExpect(jsonPath("$.items[*].phone", contains(PHONE)));
        // Every word must be on the same order, whichever order of that person it is.
        see(BUYERS + "?q=tran thi 0399000111").andExpect(jsonPath("$.items[0].orders").value(2));
    }

    @Test
    void shouldShowTheAccountOfACustomerButNotOfStaffWhoTypedTheOrder() throws Exception {
        placedBy(order(PHONE, "Đào", 1), "khach.nhat-ky@example.test", UserRole.CUSTOMER);
        placedBy(order(PHONE, "Đào", 1), "shop.nhat-ky@example.test", UserRole.STAFF);
        placedBy(order(OTHER_PHONE, "Mận", 1), "chu.nhat-ky@example.test", UserRole.ADMIN);

        see(BUYERS + "?q=" + PHONE).andExpect(jsonPath("$.items[0].accountEmail").value("khach.nhat-ky@example.test"));
        see(BUYERS + "?q=" + OTHER_PHONE).andExpect(jsonPath("$.items[0].accountEmail").isEmpty());
    }

    private void placedBy(int orderId, String email, UserRole role) {
        UserAccount account = new UserAccount("Người thử", email, "not-a-real-hash", role);
        entityManager.persist(account);
        entityManager.flush();
        entityManager.createNativeQuery("UPDATE dbo.orders SET user_id = :user WHERE id = :id")
                .setParameter("user", account.getId()).setParameter("id", orderId).executeUpdate();
    }

    private int order(String phone, String name, int quantity) throws Exception {
        return JsonPath.read(body(send(HttpMethod.POST, "/api/v1/checkout", Map.of(
                "customerName", name, "customerPhone", phone, "shippingAddressLine1", "Thôn 1",
                "shippingWard", "Xã Thử", "shippingProvince", "Thanh Hóa", "paymentMethod", "COD",
                "buyNow", Map.of("variantId", kindId, "quantity", quantity))).andExpect(status().is2xxSuccessful())), "$.id");
    }

    private Map<String, Object> goods(Map<String, Object> kind) {
        Map<String, Object> goods = new HashMap<>(Map.of(
                "name", "Ấm thử nhật ký", "categoryId", categoryId, "onSale", true,
                "images", List.of(), "kinds", List.of(kind)));
        goods.put("description", null);
        return goods;
    }

    private static Map<String, Object> kind(Integer id, int price, int quantity, Integer quantitySeen) {
        Map<String, Object> kind = new HashMap<>(Map.of("price", price, "quantity", quantity));
        kind.put("id", id);
        kind.put("quantitySeen", quantitySeen);
        return kind;
    }

    private long total(String query) throws Exception {
        return JsonPath.<Integer>read(body(see(CHANGES + query)), "$.total");
    }

    private ResultActions see(String path) throws Exception {
        return mockMvc.perform(get(path)).andExpect(status().isOk());
    }

    private ResultActions send(HttpMethod method, String path, Object body) throws Exception {
        ResultActions result = mockMvc.perform(request(method, path).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(body)));
        entityManager.flush();
        entityManager.clear();
        return result;
    }

    private static String body(ResultActions result) throws Exception {
        return result.andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
    }
}
