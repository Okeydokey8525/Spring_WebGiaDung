package vn.homestore.api.catalog.product;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;
import vn.homestore.api.catalog.category.domain.Category;
import vn.homestore.api.catalog.category.infrastructure.CategoryRepository;
import vn.homestore.api.catalog.product.domain.Product;
import vn.homestore.api.catalog.product.domain.ProductStatus;
import vn.homestore.api.catalog.product.infrastructure.ProductRepository;
import vn.homestore.api.catalog.variant.domain.ProductVariant;
import vn.homestore.api.catalog.variant.domain.VariantStatus;
import vn.homestore.api.catalog.variant.infrastructure.ProductVariantRepository;
import vn.homestore.api.common.web.RequestCorrelationFilter;
import vn.homestore.api.inventory.domain.InventoryItem;
import vn.homestore.api.inventory.infrastructure.InventoryRepository;

import java.math.BigDecimal;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.empty;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@Transactional
class ProductSearchIntegrationTests {

    @Autowired private WebApplicationContext context;
    @Autowired private RequestCorrelationFilter correlationFilter;
    @Autowired private CategoryRepository categoryRepository;
    @Autowired private ProductRepository productRepository;
    @Autowired private ProductVariantRepository variantRepository;
    @Autowired private InventoryRepository inventoryRepository;
    @Autowired private JdbcTemplate jdbcTemplate;

    private MockMvc mockMvc;
    private Category kitchen;
    private Category boards;
    private Category pans;
    private Category bedding;
    private int created;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context).addFilters(correlationFilter).apply(springSecurity()).build();
        kitchen = category("Vào bếp", "s-vao-bep", null);
        boards = category("Thớt", "s-thot", kitchen);
        pans = category("Chảo", "s-chao", kitchen);
        bedding = category("Trời lạnh", "s-troi-lanh", null);
    }

    @Test
    void shouldFindProductsTypedWithoutDiacritics() throws Exception {
        product(boards, "Thớt gỗ nghiến", 120_000, 5);
        product(kitchen, "Muỗng ăn cơm", 10_000, 5);
        product(kitchen, "Đĩa sứ trắng", 30_000, 5);

        search("thot go").andExpect(names("Thớt gỗ nghiến"));
        search("muong").andExpect(names("Muỗng ăn cơm"));
        search("dia su").andExpect(names("Đĩa sứ trắng"));
        search("THỚT").andExpect(names("Thớt gỗ nghiến"));
    }

    @Test
    void shouldRespectDiacriticsWhenTypedAndFallBackWhenNothingMatches() throws Exception {
        product(bedding, "Chăn nỉ hoa", 185_000, 5);
        product(bedding, "Đệm kê chân", 90_000, 5);

        search("chăn").andExpect(names("Chăn nỉ hoa"));
        search("chằn nĩ").andExpect(names("Chăn nỉ hoa"));
    }

    @Test
    void shouldFindOtherNamesOfTheSameGoods() throws Exception {
        product(bedding, "Chăn nỉ hoa", 185_000, 5);
        product(bedding, "Tất len cổ cao", 20_000, 5);
        product(kitchen, "Muôi vớt inox", 25_000, 5);

        search("mền").andExpect(names("Chăn nỉ hoa"));
        search("men").andExpect(names("Chăn nỉ hoa"));
        search("vớ len").andExpect(names("Tất len cổ cao"));
    }

    @Test
    void shouldPutNameMatchesBeforeCategoryMatches() throws Exception {
        product(boards, "Thớt nhựa", 50_000, 5);
        product(boards, "Giá để đồ", 60_000, 5);

        search("thớt").andExpect(names("Thớt nhựa", "Giá để đồ"));
    }

    @Test
    void shouldTreatWildcardsAsPlainText() throws Exception {
        product(boards, "Thớt nhựa", 50_000, 5);

        search("%").andExpect(names()).andExpect(jsonPath("$.totalElements").value(0));
        search("[a-z]_").andExpect(names());
        search("thớt'; DROP TABLE products --").andExpect(names("Thớt nhựa"))
                .andExpect(jsonPath("$.reading.match").value("SIMILAR"));
    }

    @Test
    void shouldIncludeChildCategoriesAndCountTheWholeShop() throws Exception {
        for (int i = 1; i <= 5; i++) {
            product(i % 2 == 0 ? boards : pans, "Món bếp " + i, 10_000 * i, 5);
        }
        product(bedding, "Chăn nỉ", 185_000, 5);

        mockMvc.perform(get("/api/v1/products").param("category", "s-vao-bep").param("size", "2").param("page", "2"))
                .andExpect(status().isOk())
                .andExpect(names("Món bếp 1"))
                .andExpect(jsonPath("$.totalElements").value(5))
                .andExpect(jsonPath("$.totalPages").value(3));
        list("category", "s-thot").andExpect(jsonPath("$.totalElements").value(2));
        list("category", "khong-co").andExpect(names());

        mockMvc.perform(get("/api/v1/categories"))
                .andExpect(jsonPath("$[?(@.slug == 's-vao-bep')].productCount").value(5))
                .andExpect(jsonPath("$[?(@.slug == 's-vao-bep')].children[?(@.slug == 's-chao')].productCount").value(3));
    }

    @Test
    void shouldFilterByPriceAndStock() throws Exception {
        product(pans, "Rẻ", 40_000, 5);
        product(pans, "Vừa", 80_000, 0);
        product(pans, "Đắt", 200_000, 5);
        product(pans, "Chưa có giá", 0, 5);

        mockMvc.perform(get("/api/v1/products").param("minPrice", "50000").param("maxPrice", "200000").param("sort", "price-asc"))
                .andExpect(names("Vừa", "Đắt"));
        mockMvc.perform(get("/api/v1/products").param("inStock", "true").param("sort", "price-desc"))
                .andExpect(names("Đắt", "Rẻ", "Chưa có giá"));
    }

    @Test
    void shouldUnderstandThePriceInTheText() throws Exception {
        product(pans, "Chảo gang", 350_000, 5);
        product(pans, "Chảo chống dính", 145_000, 5);
        product(boards, "Thớt nghiến", 420_000, 5);

        search("cái chảo trên 300.000").andExpect(names("Chảo gang"))
                .andExpect(jsonPath("$.reading.words").value("chảo"))
                .andExpect(jsonPath("$.reading.minPrice").value(300_000))
                .andExpect(jsonPath("$.reading.match").value("EXACT"));
        search("chao duoi 300k").andExpect(names("Chảo chống dính"));
        search("sản phẩm trên 300k").andExpect(names("Thớt nghiến", "Chảo gang"));
        search("chảo rẻ nhất").andExpect(names("Chảo chống dính", "Chảo gang"));
        mockMvc.perform(get("/api/v1/products").param("q", "chảo trên 100k").param("maxPrice", "200000"))
                .andExpect(names("Chảo chống dính"));
        list("sort", "default").andExpect(jsonPath("$.reading").doesNotExist());
    }

    @Test
    void shouldOfferTheClosestGoodsWhenNothingFits() throws Exception {
        product(pans, "Chảo chống dính", 145_000, 5);
        product(pans, "Chảo gang đỏ", 90_000, 5);
        product(boards, "Thớt đỏ", 50_000, 5);

        search("chảo trên 2 triệu").andExpect(names("Chảo gang đỏ", "Chảo chống dính"))
                .andExpect(jsonPath("$.reading.match").value("OTHER_PRICE"));
        search("chảo sâu lòng màu đỏ").andExpect(names("Chảo gang đỏ", "Chảo chống dính"))
                .andExpect(jsonPath("$.reading.words").value("chảo sâu lòng màu đỏ"))
                .andExpect(jsonPath("$.reading.match").value("SIMILAR"));
        search("tủ lạnh").andExpect(names());

        product(kitchen, "Rổ nhựa", 30_000, 0);
        search("rổ còn hàng").andExpect(names("Rổ nhựa")).andExpect(jsonPath("$.reading.match").value("SOLD_OUT"));
    }

    @Test
    void shouldForgiveTypingSlips() throws Exception {
        product(pans, "Chảo chống dính", 145_000, 5);
        product(boards, "Thớt nghiến", 50_000, 5);
        product(bedding, "Chăn nỉ", 185_000, 5);

        search("chaor chong dinnh").andExpect(names("Chảo chống dính"))
                .andExpect(jsonPath("$.reading.match").value("EXACT"));
        search("thowts").andExpect(names("Thớt nghiến"));
        search("mềnn").andExpect(names("Chăn nỉ"));
    }

    @Test
    void shouldSortByNewestNameAndBestSelling() throws Exception {
        Product bowl = product(kitchen, "Bát sứ", 30_000, 5);
        Product basket = product(kitchen, "Ấm trà", 40_000, 5);
        Product pan = product(kitchen, "Đũa tre", 20_000, 0);
        order("S-1", "DELIVERED", 1, basket);
        order("S-2", "CANCELLED", 9, bowl);

        list("sort", "default").andExpect(names("Ấm trà", "Bát sứ", "Đũa tre"));
        list("sort", "name-asc").andExpect(names("Ấm trà", "Bát sứ", "Đũa tre"));
        list("sort", "best-selling").andExpect(names("Ấm trà", "Bát sứ", "Đũa tre"));

        order("S-3", "PENDING", 5, pan);
        list("sort", "best-selling").andExpect(names("Đũa tre", "Ấm trà", "Bát sứ"));
    }

    @Test
    void shouldRejectInvalidFilters() throws Exception {
        list("sort", "random").andExpect(status().isBadRequest());
        list("minPrice", "abc").andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/v1/products").param("minPrice", "2").param("maxPrice", "1"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void shouldSuggestRelatedProducts() throws Exception {
        Product board = product(boards, "Thớt gỗ", 120_000, 5);
        product(boards, "Thớt nhựa rẻ", 30_000, 5);
        product(boards, "Thớt tre", 110_000, 5);
        product(boards, "Thớt đã hết", 120_000, 0);
        product(pans, "Chảo gang", 120_000, 5);
        Product blanket = product(bedding, "Chăn nỉ", 185_000, 5);
        product(bedding, "Tất len", 20_000, 5);

        mockMvc.perform(get("/api/v1/products/{slug}/related", board.getSlug()).param("size", "6"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].name", contains(
                        "Thớt tre", "Thớt nhựa rẻ", "Chảo gang", "Tất len", "Chăn nỉ", "Thớt đã hết")));

        order("S-4", "PENDING", 1, board, blanket);
        mockMvc.perform(get("/api/v1/products/{slug}/related", blanket.getSlug()).param("size", "2"))
                .andExpect(jsonPath("$[*].name", contains("Tất len", "Thớt gỗ")));

        mockMvc.perform(get("/api/v1/products/khong-co/related")).andExpect(status().isNotFound());
    }

    @Test
    void shouldSuggestGoodsCloseToEverythingViewed() throws Exception {
        Product gang = product(pans, "Chảo gang sâu lòng", 150_000, 5);
        Product nonStick = product(pans, "Chảo chống dính", 145_000, 5);
        product(pans, "Chảo chống dính sâu lòng", 160_000, 5);
        product(bedding, "Chăn nỉ", 185_000, 5);
        product(pans, "Vung kính", 40_000, 5);

        mockMvc.perform(get("/api/v1/products/suggestions").param("viewed", gang.getSlug(), nonStick.getSlug(), "da-go"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].name", contains("Chảo chống dính sâu lòng", "Vung kính", "Chăn nỉ")));
        mockMvc.perform(get("/api/v1/products/suggestions").param("viewed", "da-go"))
                .andExpect(status().isOk()).andExpect(jsonPath("$", empty()));
        mockMvc.perform(get("/api/v1/products/suggestions")).andExpect(status().isBadRequest());
    }

    private ResultActions search(String query) throws Exception {
        return list("q", query);
    }

    private ResultActions list(String parameter, String value) throws Exception {
        MockHttpServletRequestBuilder request = get("/api/v1/products").param(parameter, value);
        return mockMvc.perform(request);
    }

    private static org.springframework.test.web.servlet.ResultMatcher names(String... expected) {
        return expected.length == 0
                ? jsonPath("$.items", empty())
                : jsonPath("$.items[*].name", contains(expected));
    }

    private Category category(String name, String slug, Category parent) {
        Category category = new Category(name, slug);
        category.setParentId(parent != null ? parent.getId() : null);
        return categoryRepository.saveAndFlush(category);
    }

    /** Later calls are newer: created_at is set explicitly because several inserts can share one millisecond. */
    private Product product(Category category, String name, long price, int stock) {
        int number = ++created;
        Product product = productRepository.saveAndFlush(new Product(
                category.getId(), null, name, "s-mon-" + number, null, null, ProductStatus.ACTIVE, null, null));
        jdbcTemplate.update("UPDATE dbo.products SET created_at = DATEADD(MINUTE, ?, '2026-01-01') WHERE id = ?",
                number, product.getId());
        ProductVariant variant = variantRepository.saveAndFlush(new ProductVariant(
                product.getId(), "S-SKU-" + number, null, "Mặc định", BigDecimal.valueOf(price), null, null, "VND",
                VariantStatus.ACTIVE, 0));
        inventoryRepository.saveAndFlush(new InventoryItem(variant.getId(), variant.getSku(), stock, 2, false));
        return product;
    }

    private void order(String number, String status, int quantity, Product... products) {
        jdbcTemplate.update("""
                INSERT INTO dbo.orders (order_number, customer_name, customer_phone, shipping_address_line1,
                    shipping_province, order_status, subtotal, total_amount)
                VALUES (?, N'Khách', '0900000000', N'Thôn 1', N'Thanh Hóa', ?, 0, 0)
                """, number, status);
        for (Product product : products) {
            jdbcTemplate.update("""
                    INSERT INTO dbo.order_items (order_id, variant_id, product_id, product_name, product_slug,
                        variant_title, sku, unit_price, quantity, line_total)
                    SELECT o.id, v.id, p.id, p.name, p.slug, v.title, v.sku, v.price, ?, 0
                    FROM dbo.orders o, dbo.products p JOIN dbo.product_variants v ON v.product_id = p.id
                    WHERE o.order_number = ? AND p.id = ?
                    """, quantity, number, product.getId());
        }
    }
}
