package vn.homestore.api.content;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.test.context.support.WithAnonymousUser;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.security.core.userdetails.UserDetailsService;
import vn.homestore.api.identity.domain.UserAccount;
import vn.homestore.api.identity.domain.UserRole;
import vn.homestore.api.identity.infrastructure.UserAccountRepository;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;
import tools.jackson.databind.json.JsonMapper;
import vn.homestore.api.catalog.category.domain.Category;
import vn.homestore.api.catalog.category.infrastructure.CategoryRepository;
import vn.homestore.api.catalog.product.api.PublicProductSummaryResponse;
import vn.homestore.api.catalog.product.domain.Product;
import vn.homestore.api.catalog.product.domain.ProductStatus;
import vn.homestore.api.catalog.product.infrastructure.ProductRepository;
import vn.homestore.api.catalog.variant.domain.ProductVariant;
import vn.homestore.api.catalog.variant.domain.VariantStatus;
import vn.homestore.api.catalog.variant.infrastructure.ProductVariantRepository;
import vn.homestore.api.content.home.api.AdminHomeResponse;
import vn.homestore.api.content.home.api.AdminHomeResponse.Mode;
import vn.homestore.api.content.home.application.HomeService;
import vn.homestore.api.content.home.domain.HomeSection;
import vn.homestore.api.inventory.domain.InventoryItem;
import vn.homestore.api.inventory.infrastructure.InventoryRepository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.hamcrest.Matchers.contains;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@Transactional
@WithMockUser(roles = "ADMIN")
class HomeIntegrationTests {

    private static final String ADMIN = "/api/v1/admin/home";
    /** Far in the future, so orders other tests leave in the database never fall inside these periods. */
    private static final LocalDate TODAY = LocalDate.of(2099, 5, 20);

    @Autowired private WebApplicationContext context;
    @Autowired private HomeService homeService;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private CategoryRepository categoryRepository;
    @Autowired private ProductRepository productRepository;
    @Autowired private ProductVariantRepository variantRepository;
    @Autowired private InventoryRepository inventoryRepository;
    @Autowired private UserAccountRepository accounts;
    @Autowired private UserDetailsService userDetails;

    private MockMvc mockMvc;
    private Category kitchen;
    private Category bedroom;
    private List<ProductVariant> pots;
    private List<ProductVariant> blankets;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
        jdbc.update("UPDATE dbo.categories SET is_active = 0");
        kitchen = category("Bếp thử", "h-bep", null, 1);
        bedroom = category("Buồng ngủ thử", "h-ngu", null, 2);
        Category pans = category("Nồi thử", "h-noi", kitchen.getId(), 1);
        pots = List.of(goods(pans, "h-noi-1"), goods(pans, "h-noi-2"), goods(pans, "h-noi-3"));
        blankets = List.of(goods(bedroom, "h-chan-1"), goods(bedroom, "h-chan-2"), goods(bedroom, "h-chan-3"));
    }

    @Test
    void shouldKeepTheOwnersOrderWhileNobodyBuysOrViews() {
        assertThat(homeService.show(TODAY).blockCategoryIds()).containsExactly(kitchen.getId(), bedroom.getId());
    }

    @Test
    void shouldPutTheGroupCustomersBuyFromFirst() {
        views(pots.get(0), TODAY, 9);
        assertThat(homeService.show(TODAY).blockCategoryIds()).startsWith(kitchen.getId());

        // One purchase outweighs nine views, and quantity does not multiply it.
        order(TODAY, "CONFIRMED", blankets.get(0), 1);
        assertThat(homeService.show(TODAY).blockCategoryIds()).startsWith(bedroom.getId());

        views(pots.get(1), TODAY, 2);
        assertThat(homeService.show(TODAY).blockCategoryIds()).startsWith(kitchen.getId());

        AdminHomeResponse.Group first = homeService.edit(TODAY).groups().get(0);
        assertThat(first.viewed()).isEqualTo(11);
        assertThat(first.bought()).isZero();
        assertThat(first.productCount()).isEqualTo(3);
    }

    @Test
    void shouldCountRecentDaysMoreAndForgetAfterThirtyDays() {
        views(pots.get(0), TODAY.minusDays(28), 10);
        views(blankets.get(0), TODAY.minusDays(1), 2);
        assertThat(homeService.show(TODAY).blockCategoryIds()).startsWith(bedroom.getId());

        assertThat(homeService.edit(TODAY.plusDays(1)).groups()).extracting(AdminHomeResponse.Group::viewed)
                .containsExactly(2L, 10L);
        assertThat(homeService.edit(TODAY.plusDays(2)).groups()).extracting(AdminHomeResponse.Group::viewed)
                .containsExactly(2L, 0L);
    }

    @Test
    void shouldFollowThePinsOfTheOwner() throws Exception {
        order(TODAY, "DELIVERED", pots.get(0), 1);
        Category small = category("Nhóm ít hàng", "h-it", null, 3);
        assertThat(homeService.show(TODAY).blockCategoryIds()).doesNotContain(small.getId());
        goods(small, "h-it-1");
        assertThat(homeService.show(TODAY).blockCategoryIds()).doesNotContain(small.getId());

        save(allSections(), List.of(small.getId(), bedroom.getId()), List.of(kitchen.getId()), 5)
                .andExpect(status().isOk());

        assertThat(homeService.show(TODAY).blockCategoryIds()).containsExactly(small.getId(), bedroom.getId());
        assertThat(homeService.edit(TODAY).groups()).extracting(AdminHomeResponse.Group::mode)
                .containsExactly(Mode.PINNED, Mode.PINNED, Mode.HIDDEN);
    }

    @Test
    void shouldShowSixBlocksAtMost() {
        for (int i = 0; i < 6; i++) {
            Category extra = category("Nhóm " + i, "h-nhom-" + i, null, 10 + i);
            for (int j = 0; j < 3; j++) {
                goods(extra, "h-nhom-" + i + "-" + j);
            }
        }

        assertThat(homeService.show(TODAY).blockCategoryIds()).hasSize(6);
    }

    @Test
    void shouldShowBestSellersOnlyWhenEnoughDifferentGoodsWereOrdered() throws Exception {
        save(allSections(), List.of(), List.of(), 3).andExpect(status().isOk());
        order(TODAY, "CONFIRMED", pots.get(0), 1);
        order(TODAY.minusDays(2), "DELIVERED", pots.get(1), 5);
        order(TODAY.minusDays(3), "PENDING", pots.get(2), 9);
        order(TODAY.minusDays(3), "CANCELLED", blankets.get(1), 9);
        assertThat(homeService.show(TODAY).soldThisMonth()).isEmpty();

        order(TODAY.minusDays(10), "SHIPPED", blankets.get(0), 3);
        assertThat(homeService.show(TODAY).soldThisWeek()).isEmpty();
        assertThat(homeService.show(TODAY).soldThisMonth()).extracting(PublicProductSummaryResponse::slug)
                .containsExactly("h-noi-2", "h-chan-1", "h-noi-1");
        assertThat(homeService.edit(TODAY).goodsSoldThisWeek()).isEqualTo(2);
        assertThat(homeService.edit(TODAY).goodsSoldThisMonth()).isEqualTo(3);

        jdbc.update("UPDATE dbo.inventory_items SET quantity_on_hand = 0 WHERE variant_id = ?", pots.get(1).getId());
        assertThat(homeService.show(TODAY).soldThisMonth()).isEmpty();
    }

    @Test
    void shouldSaveTheOrderAndTheHiddenSections() throws Exception {
        List<Map<String, Object>> sections = allSections();
        sections.add(0, sections.remove(sections.size() - 1));
        sections.set(1, Map.of("key", "QUICK_CATEGORIES", "shown", false));
        save(sections, List.of(), List.of(), 4).andExpect(status().isOk())
                .andExpect(jsonPath("$.sections[0].key").value("NEWS"))
                .andExpect(jsonPath("$.sections[1].shown").value(false))
                .andExpect(jsonPath("$.bestSellerMinimum").value(4));

        assertThat(homeService.show(TODAY).sections())
                .startsWith(HomeSection.NEWS, HomeSection.DISCOUNTS).doesNotContain(HomeSection.QUICK_CATEGORIES);
    }

    @Test
    void shouldKeepTheLayoutThatWasLiveBeforeEditing() throws Exception {
        save(allSections(), List.of(kitchen.getId()), List.of(bedroom.getId()), 5)
                .andExpect(status().isOk());
        save(allSections(), List.of(bedroom.getId()), List.of(), 6).andExpect(status().isOk());

        var mapper = JsonMapper.builder().build();
        String versions = mockMvc.perform(get(ADMIN + "/versions")).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        long id = mapper.readTree(versions).get(0).get("id").asLong();
        mockMvc.perform(get(ADMIN + "/versions/{id}", id))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.layout.bestSellerMinimum").value(5))
                .andExpect(jsonPath("$.layout.pinnedCategoryIds[0]").value(kitchen.getId()))
                .andExpect(jsonPath("$.layout.hiddenCategoryIds[0]").value(bedroom.getId()));
    }

    @Test
    @WithAnonymousUser
    void shouldAggregateSanitizedSearchesWithoutReportingContactDetails() throws Exception {
        var session = new org.springframework.mock.web.MockHttpSession();
        for (var term : List.of("Thố gốm tìm thử", "thố gốm tìm thử", "khach@example.com", "khach@example.com")) {
            String event = JsonMapper.builder().build().writeValueAsString(Map.of("term", term, "event", "NO_RESULTS"));
            mockMvc.perform(post("/api/v1/search/events").session(session).with(csrf())
                            .contentType(MediaType.APPLICATION_JSON).content(event))
                    .andExpect(status().isNoContent());
        }
        mockMvc.perform(get("/api/v1/admin/sales/search").with(
                        user("owner").roles("ADMIN"))
                        .param("missesOnly", "true"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.term == 'thố gốm tìm thử')].misses", contains(2)))
                .andExpect(jsonPath("$[?(@.term == 'khach@example.com')]").isEmpty());
    }

    @Test
    void shouldReadTheSameDraftForTheSameAccountInAnotherSession() throws Exception {
        var owner = accounts.saveAndFlush(new UserAccount("Chủ thử", "draft-owner@example.com", "fixture", UserRole.ADMIN));
        var other = accounts.saveAndFlush(new UserAccount("Chủ khác", "draft-other@example.com", "fixture", UserRole.ADMIN));
        String draft = JsonMapper.builder().build().writeValueAsString(Map.of("sections", allSections(),
                "pinnedCategoryIds", List.of(kitchen.getId()), "hiddenCategoryIds", List.of(bedroom.getId()),
                "bestSellerMinimum", 7));

        mockMvc.perform(put(ADMIN + "/draft").with(user(userDetails.loadUserByUsername(owner.getEmail())))
                        .with(csrf()).contentType(MediaType.APPLICATION_JSON).content(draft))
                .andExpect(status().isOk()).andExpect(jsonPath("$.layout.bestSellerMinimum").value(7));
        mockMvc.perform(get(ADMIN + "/draft").with(user(userDetails.loadUserByUsername(owner.getEmail()))))
                .andExpect(status().isOk()).andExpect(jsonPath("$.layout.pinnedCategoryIds[0]").value(kitchen.getId()));
        mockMvc.perform(get(ADMIN + "/draft").with(user(userDetails.loadUserByUsername(other.getEmail()))))
                .andExpect(status().isOk()).andExpect(jsonPath("$.layout").isEmpty());
        assertThat(homeService.edit(TODAY).bestSellerMinimum()).isNotEqualTo(7);
    }

    @Test
    void shouldRefuseWhatDoesNotFit() throws Exception {
        save(allSections().subList(0, 3), List.of(), List.of(), 5).andExpect(status().isBadRequest());
        save(allSections(), List.of(), List.of(), 2).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.bestSellerMinimum").value("Ít nhất 3 món."));
        save(allSections(), List.of(-1L), List.of(), 5).andExpect(status().isBadRequest());
        save(allSections(), List.of(kitchen.getId()), List.of(kitchen.getId()), 5).andExpect(status().isBadRequest());
    }

    @Test
    @WithAnonymousUser
    void shouldCountTheViewsOfCustomers() throws Exception {
        view("h-noi-1").andExpect(status().isNoContent());
        view("h-noi-1").andExpect(status().isNoContent());
        view("h-khong-co").andExpect(status().isNoContent());

        assertThat(viewsOf(pots.get(0))).isEqualTo(2);
        mockMvc.perform(post("/api/v1/products/h-noi-1/views")).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/home")).andExpect(status().isOk())
                .andExpect(jsonPath("$.sections").isArray())
                .andExpect(jsonPath("$.blockCategoryIds[0]").value(kitchen.getId()));
        mockMvc.perform(get(ADMIN)).andExpect(status().isUnauthorized());
    }

    @Test
    void shouldNotCountTheOwner() throws Exception {
        view("h-noi-1").andExpect(status().isNoContent());

        assertThat(viewsOf(pots.get(0))).isZero();
    }

    @Test
    @WithAnonymousUser
    void shouldRankSearchOpensAheadOfGeneralViews() throws Exception {
        LocalDate today = LocalDate.now();
        views(pots.get(0), today, 25);
        views(pots.get(2), today.minusDays(7), 100);
        mockMvc.perform(post("/api/v1/products/h-noi-2/views").param("fromSearch", "true").with(csrf()))
                .andExpect(status().isNoContent());
        mockMvc.perform(get("/api/v1/search/trending"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.ranked").value(true))
                .andExpect(jsonPath("$.items[0].slug").value("h-noi-2"))
                .andExpect(jsonPath("$.items[1].slug").value("h-noi-1"))
                .andExpect(jsonPath("$.items[?(@.slug == 'h-noi-3')]").isEmpty());
    }

    @Test
    @WithMockUser(roles = "CUSTOMER")
    void shouldKeepCustomersFromEditing() throws Exception {
        save(allSections(), List.of(), List.of(), 5).andExpect(status().isForbidden());
    }

    private ResultActions view(String slug) throws Exception {
        return mockMvc.perform(post("/api/v1/products/" + slug + "/views").with(csrf()));
    }

    private int viewsOf(ProductVariant variant) {
        return jdbc.queryForObject("SELECT COALESCE(SUM(views), 0) FROM dbo.product_views WHERE product_id = ?",
                Integer.class, variant.getProductId());
    }

    private static List<Map<String, Object>> allSections() {
        return new ArrayList<>(Arrays.stream(HomeSection.values())
                .map(section -> Map.<String, Object>of("key", section.name(), "shown", true)).toList());
    }

    private ResultActions save(List<Map<String, Object>> sections, List<Long> pinned, List<Long> hidden, int minimum)
            throws Exception {
        return mockMvc.perform(put(ADMIN).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content(JsonMapper.builder().build().writeValueAsString(Map.of(
                        "sections", sections, "pinnedCategoryIds", pinned, "hiddenCategoryIds", hidden,
                        "bestSellerMinimum", minimum))));
    }

    private Category category(String name, String slug, Long parentId, int sortOrder) {
        Category category = new Category(name, slug);
        category.setParentId(parentId);
        category.setSortOrder(sortOrder);
        return categoryRepository.saveAndFlush(category);
    }

    private ProductVariant goods(Category category, String slug) {
        Product product = productRepository.saveAndFlush(new Product(
                category.getId(), null, slug, slug, null, null, ProductStatus.ACTIVE, null, null));
        ProductVariant variant = variantRepository.saveAndFlush(new ProductVariant(
                product.getId(), "SKU-" + slug, null, slug, BigDecimal.valueOf(50_000), null, null, "VND",
                VariantStatus.ACTIVE, 0));
        inventoryRepository.saveAndFlush(new InventoryItem(variant.getId(), variant.getSku(), 20, 3, false));
        return variant;
    }

    private void views(ProductVariant variant, LocalDate day, int count) {
        jdbc.update("INSERT INTO dbo.product_views (product_id, viewed_on, views) VALUES (?, ?, ?)",
                variant.getProductId(), day, count);
    }

    /** Written straight to the tables because an order always takes the current time. */
    private void order(LocalDate day, String status, ProductVariant variant, int quantity) {
        String number = "TEST-" + Long.toString(System.nanoTime(), 36);
        jdbc.update("""
                INSERT INTO dbo.orders (order_number, customer_name, customer_phone, shipping_address_line1,
                    shipping_province, order_status, subtotal, total_amount, created_at)
                VALUES (?, N'Khách Đo', '0900000009', N'Thôn 1', N'Thanh Hóa', ?, 1000, 1000, ?)
                """, number, status, day.atTime(23, 30));
        jdbc.update("""
                INSERT INTO dbo.order_items (order_id, variant_id, product_id, product_name, product_slug,
                    variant_title, sku, unit_price, quantity, line_total)
                SELECT o.id, v.id, v.product_id, v.title, v.title, v.title, v.sku, 1000, ?, 1000
                FROM dbo.orders o, dbo.product_variants v WHERE o.order_number = ? AND v.id = ?
                """, quantity, number, variant.getId());
    }
}
