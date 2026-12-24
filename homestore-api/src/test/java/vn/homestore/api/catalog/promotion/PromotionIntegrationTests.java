package vn.homestore.api.catalog.promotion;

import com.jayway.jsonpath.JsonPath;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.test.context.support.WithAnonymousUser;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;
import tools.jackson.databind.json.JsonMapper;
import vn.homestore.api.catalog.category.domain.Category;
import vn.homestore.api.catalog.category.infrastructure.CategoryRepository;
import vn.homestore.api.catalog.product.domain.Product;
import vn.homestore.api.catalog.product.domain.ProductStatus;
import vn.homestore.api.catalog.product.infrastructure.ProductRepository;
import vn.homestore.api.catalog.variant.domain.ProductVariant;
import vn.homestore.api.catalog.variant.domain.VariantStatus;
import vn.homestore.api.catalog.variant.infrastructure.ProductVariantRepository;
import vn.homestore.api.inventory.domain.InventoryItem;
import vn.homestore.api.inventory.infrastructure.InventoryRepository;
import vn.homestore.api.shop.application.ShopSettingsService;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@Transactional
@WithMockUser(roles = "ADMIN")
class PromotionIntegrationTests {

    private static final String ADMIN = "/api/v1/admin/promotions";
    private static final String CART = "promotion-test-cart";
    private static final String CATEGORY = "km-do-bep";

    @Autowired private WebApplicationContext context;
    @Autowired private CategoryRepository categoryRepository;
    @Autowired private ProductRepository productRepository;
    @Autowired private ProductVariantRepository variantRepository;
    @Autowired private InventoryRepository inventoryRepository;
    @Autowired private ShopSettingsService shopSettingsService;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private EntityManager entityManager;

    private final LocalDate today = LocalDate.now();
    private MockMvc mockMvc;
    private Category category;
    private Product pan;
    private ProductVariant smallPan;
    private ProductVariant bigPan;
    private ProductVariant pot;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
        shopSettingsService.switchOrdering(true);
        category = categoryRepository.saveAndFlush(new Category("Đồ bếp thử", CATEGORY));
        pan = product("Chảo thử", "km-chao");
        smallPan = variant(pan, "KM-CHAO-24", 100_000, null, 10);
        bigPan = variant(pan, "KM-CHAO-28", 200_000, null, 10);
        pot = variant(product("Nồi thử", "km-noi"), "KM-NOI", 300_000, null, 10);
    }

    @Test
    void shouldUseThePromotionPriceEverywhere() throws Exception {
        create(form(today, today.plusDays(2), Map.of(smallPan, 75_000, bigPan, 180_000)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("RUNNING"))
                .andExpect(jsonPath("$.goods.length()").value(1))
                .andExpect(jsonPath("$.goods[0].kinds[0].price").value(100_000))
                .andExpect(jsonPath("$.prices['" + smallPan.getId() + "']").value(75_000));

        search("sort=price-asc").andExpect(jsonPath("$.items[0].slug").value("km-chao"))
                .andExpect(jsonPath("$.items[0].priceRange.minPrice").value(75_000))
                .andExpect(jsonPath("$.items[0].priceRange.maxPrice").value(180_000))
                .andExpect(jsonPath("$.items[0].priceRange.minCompareAtPrice").value(100_000))
                .andExpect(jsonPath("$.items[0].priceRange.discountPercent").value(25))
                .andExpect(jsonPath("$.items[0].priceRange.discountEndsOn").value(today.plusDays(2).toString()));
        assertThat(slugs("maxPrice=80000")).containsExactly("km-chao");

        mockMvc.perform(get("/api/v1/products/km-chao"))
                .andExpect(jsonPath("$.variants[0].price").value(75_000))
                .andExpect(jsonPath("$.variants[0].compareAtPrice").value(100_000))
                .andExpect(jsonPath("$.variants[1].discountPercent").value(10));

        addToCart(smallPan, 2).andExpect(status().isOk())
                .andExpect(jsonPath("$.subtotal").value(150_000))
                .andExpect(jsonPath("$.items[0].compareAtPrice").value(100_000));
        checkout(200_000).andExpect(status().isConflict());
        checkout(150_000).andExpect(status().isCreated())
                .andExpect(jsonPath("$.subtotal").value(150_000))
                .andExpect(jsonPath("$.items[0].unitPrice").value(75_000));
    }

    @Test
    void shouldGoBackToTheNormalPriceOutsideThePromotion() throws Exception {
        create(form(today.plusDays(1), today.plusDays(2), Map.of(pot, 200_000)))
                .andExpect(jsonPath("$.status").value("COMING"));
        assertThat(slugs("discounted=true")).isEmpty();
        addToCart(pot, 1).andExpect(jsonPath("$.subtotal").value(300_000));

        Integer id = id(create(form(today, today, Map.of(pot, 250_000))));
        mockMvc.perform(cart()).andExpect(jsonPath("$.subtotal").value(250_000));
        jdbc.update("UPDATE dbo.promotions SET starts_on = ?, ends_on = ? WHERE id = ?",
                today.minusDays(3), today.minusDays(1), id);
        mockMvc.perform(cart()).andExpect(jsonPath("$.subtotal").value(300_000));
    }

    @Test
    void shouldGiveTheLowestPriceWhenPromotionsOverlap() throws Exception {
        create(form(today, today.plusDays(9), Map.of(pot, 270_000))).andExpect(status().isCreated());
        create(form(today, today.plusDays(1), Map.of(pot, 240_000))).andExpect(status().isCreated());

        search("discounted=true").andExpect(jsonPath("$.items[0].priceRange.minPrice").value(240_000))
                .andExpect(jsonPath("$.items[0].priceRange.discountEndsOn").value(today.plusDays(1).toString()));
    }

    @Test
    void shouldIgnoreAPromotionThatIsNoLongerCheaper() throws Exception {
        create(form(today, today, Map.of(pot, 250_000))).andExpect(status().isCreated());
        jdbc.update("UPDATE dbo.product_variants SET price = 200000 WHERE id = ?", pot.getId());

        assertThat(slugs("discounted=true")).isEmpty();
        assertThat(slugs("maxPrice=200000&minPrice=200000")).contains("km-noi");
    }

    @Test
    void shouldFilterAndSortByDiscount() throws Exception {
        variant(product("Khay thử", "km-khay"), "KM-KHAY", 50_000, 100_000, 5);
        variant(product("Rổ thử", "km-ro"), "KM-RO", 50_000, 50_000, 5);
        create(form(today, today, Map.of(pot, 210_000, smallPan, 90_000))).andExpect(status().isCreated());

        assertThat(slugs("discounted=true&sort=discount")).containsExactly("km-khay", "km-noi", "km-chao");
        assertThat(slugs("q=chảo đang giảm giá")).containsExactly("km-chao");
        assertThat(slugs("q=giảm giá nhiều nhất")).containsExactly("km-khay", "km-noi", "km-chao");
        search("q=rổ giảm giá").andExpect(jsonPath("$.items[0].slug").value("km-ro"))
                .andExpect(jsonPath("$.reading.match").value("NOT_DISCOUNTED"));
    }

    @Test
    void shouldExplainWhatIsWrong() throws Exception {
        create(Map.of("name", " ", "prices", List.of())).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.name").value("Nhập tên đợt giảm giá."))
                .andExpect(jsonPath("$.errors.endsOn").value("Chọn ngày kết thúc."))
                .andExpect(jsonPath("$.errors.prices").value("Chọn ít nhất một món."));
        create(form(today, today.minusDays(1), Map.of(pot, 1_000))).andExpect(status().isBadRequest());
        create(form(today.minusDays(5), today.minusDays(1), Map.of(pot, 1_000))).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("Ngày kết thúc đã qua rồi. Chọn từ hôm nay trở đi."));
        create(form(today, today, Map.of(pot, 300_000))).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("Giá giảm của “Nồi thử” phải thấp hơn giá đang bán."));
        create(form(today, today, Map.of(pot, 0))).andExpect(status().isBadRequest());
    }

    @Test
    void shouldEditAndRemove() throws Exception {
        Integer id = id(create(form(today, today, Map.of(pot, 250_000, smallPan, 90_000))));
        mockMvc.perform(put(ADMIN + "/" + id).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content(json(form(today, today.plusDays(1), Map.of(pot, 240_000, bigPan, 150_000)))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.prices.length()").value(2))
                .andExpect(jsonPath("$.prices['" + pot.getId() + "']").value(240_000));
        mockMvc.perform(get(ADMIN)).andExpect(jsonPath("$[?(@.id == " + id + ")].goods.length()").value(2));

        mockMvc.perform(delete(ADMIN + "/" + id).with(csrf())).andExpect(status().isNoContent());
        mockMvc.perform(get(ADMIN + "/" + id)).andExpect(status().isNotFound());
        entityManager.flush();
        assertThat(slugs("discounted=true")).isEmpty();
    }

    @Test
    void shouldSuggestGoodsThatHardlySell() throws Exception {
        assertThat(slowGoods()).doesNotContain("Nồi thử", "Chảo thử");

        jdbc.update("UPDATE dbo.products SET created_at = DATEADD(DAY, -40, SYSUTCDATETIME()) WHERE slug LIKE 'km-%'");
        // Money held: pans 10 x 100.000 + 10 x 200.000, pots 10 x 300.000 less what sold.
        addToCart(pot, 1);
        checkout(300_000).andExpect(status().isCreated());
        assertThat(slowGoods()).containsSubsequence("Chảo thử", "Nồi thử");

        create(form(today.plusDays(1), today.plusDays(2), Map.of(smallPan, 90_000))).andExpect(status().isCreated());
        assertThat(slowGoods()).contains("Nồi thử").doesNotContain("Chảo thử");

        addToCart(pot, 5);
        checkout(1_500_000).andExpect(status().isCreated());
        assertThat(slowGoods()).doesNotContain("Nồi thử");
    }

    @Test
    void shouldListGoodsToChooseFrom() throws Exception {
        mockMvc.perform(get(ADMIN + "/goods").param("categoryId", category.getId().toString()))
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].name").value("Chảo thử"))
                .andExpect(jsonPath("$[0].kinds.length()").value(2));
        mockMvc.perform(get(ADMIN + "/goods").param("productId", pan.getId().toString()))
                .andExpect(jsonPath("$[0].kinds[1].quantity").value(10));
        mockMvc.perform(get(ADMIN + "/goods")).andExpect(status().isBadRequest());
    }

    @Test
    @WithAnonymousUser
    void shouldLetVisitorsReadOnlyWhatIsRunning() throws Exception {
        mockMvc.perform(get("/api/v1/promotions")).andExpect(status().isOk()).andExpect(jsonPath("$").isArray());
        mockMvc.perform(get(ADMIN)).andExpect(status().isUnauthorized());
    }

    @Test
    @WithMockUser(roles = "CUSTOMER")
    void shouldKeepCustomersFromChangingPrices() throws Exception {
        create(form(today, today, Map.of(pot, 1_000))).andExpect(status().isForbidden());
    }

    private Product product(String name, String slug) {
        return productRepository.saveAndFlush(new Product(
                category.getId(), null, name, slug, null, null, ProductStatus.ACTIVE, null, null));
    }

    private ProductVariant variant(Product product, String sku, int price, Integer oldPrice, int quantity) {
        ProductVariant variant = variantRepository.saveAndFlush(new ProductVariant(
                product.getId(), sku, null, sku, BigDecimal.valueOf(price),
                oldPrice == null ? null : BigDecimal.valueOf(oldPrice), null, "VND", VariantStatus.ACTIVE, 0));
        inventoryRepository.saveAndFlush(new InventoryItem(variant.getId(), sku, quantity, 2, false));
        return variant;
    }

    private Map<String, Object> form(LocalDate startsOn, LocalDate endsOn, Map<ProductVariant, Integer> prices) {
        Map<String, Object> form = new HashMap<>();
        form.put("name", "Xả hàng thử");
        form.put("startsOn", startsOn.toString());
        form.put("endsOn", endsOn.toString());
        form.put("prices", prices.entrySet().stream()
                .map(entry -> Map.of("variantId", entry.getKey().getId(), "price", entry.getValue()))
                .toList());
        return form;
    }

    private ResultActions create(Map<String, Object> form) throws Exception {
        return mockMvc.perform(post(ADMIN).with(csrf()).contentType(MediaType.APPLICATION_JSON).content(json(form)));
    }

    /** Only the goods of this test: the category keeps the ones left in the database out. */
    private ResultActions search(String query) throws Exception {
        var request = get("/api/v1/products").param("category", CATEGORY);
        for (String pair : query.split("&")) {
            request.param(pair.substring(0, pair.indexOf('=')), pair.substring(pair.indexOf('=') + 1));
        }
        return mockMvc.perform(request).andExpect(status().isOk());
    }

    private List<String> slugs(String query) throws Exception {
        return JsonPath.read(search(query).andReturn().getResponse().getContentAsString(), "$.items[*].slug");
    }

    private List<String> slowGoods() throws Exception {
        return JsonPath.read(mockMvc.perform(get(ADMIN + "/slow-goods")).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8), "$[*].name");
    }

    private ResultActions addToCart(ProductVariant variant, int quantity) throws Exception {
        return mockMvc.perform(post("/api/v1/cart/items").with(csrf()).header("X-Cart-Token", CART)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json(Map.of("variantId", variant.getId(), "quantity", quantity))));
    }

    private static MockHttpServletRequestBuilder cart() {
        return get("/api/v1/cart").header("X-Cart-Token", CART);
    }

    private ResultActions checkout(int expectedSubtotal) throws Exception {
        return mockMvc.perform(post("/api/v1/checkout").with(csrf()).header("X-Cart-Token", CART)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json(Map.of(
                        "customerName", "Khách Thử", "customerPhone", "0987654321",
                        "shippingAddressLine1", "Thôn 1", "shippingWard", "Xã Thử", "shippingProvince", "Thanh Hóa",
                        "paymentMethod", "COD", "expectedSubtotal", expectedSubtotal))));
    }

    private static Integer id(ResultActions created) throws Exception {
        return JsonPath.read(created.andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString(), "$.id");
    }

    private static String json(Object value) {
        return JsonMapper.builder().build().writeValueAsString(value);
    }
}
