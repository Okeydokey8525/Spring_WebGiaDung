package vn.homestore.api.catalog.product;

import jakarta.persistence.EntityManager;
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
    @Autowired private EntityManager entityManager;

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
    void shouldCountAttributesAcrossPagesAndMatchTheSameSellableVariant() throws Exception {
        Product first = product(pans, "Chảo nhiều cỡ", 90_000, 3);
        Product second = product(pans, "Chảo gang", 180_000, 3);
        long size = insertId("INSERT INTO dbo.attributes(name, slug) OUTPUT INSERTED.id VALUES (N'Cỡ chảo', 's-co')");
        long material = insertId("INSERT INTO dbo.attributes(name, slug) OUTPUT INSERTED.id VALUES (N'Chất liệu thử', 's-lieu')");
        long small = attributeValue(size, "24 cm", "24-cm");
        long large = attributeValue(size, "28 cm", "28-cm");
        long iron = attributeValue(material, "Gang", "gang");
        long firstSmall = jdbcTemplate.queryForObject("SELECT id FROM dbo.product_variants WHERE product_id = ?",
                Long.class, first.getId());
        ProductVariant firstLarge = variantRepository.saveAndFlush(new ProductVariant(
                first.getId(), "S-SKU-28", null, "28 cm", BigDecimal.valueOf(170_000), null, null, "VND",
                VariantStatus.ACTIVE, 1));
        inventoryRepository.saveAndFlush(new InventoryItem(firstLarge.getId(), firstLarge.getSku(), 0, 2, false));
        long firstSize = assignAttribute(first, size, small, large);
        jdbcTemplate.update("""
                INSERT INTO dbo.variant_attribute_values(variant_id, product_attribute_id, attribute_value_id)
                VALUES (?, ?, ?), (?, ?, ?)
                """, firstSmall, firstSize, small, firstLarge.getId(), firstSize, large);
        assignAttribute(second, size, large);
        assignAttribute(second, material, iron);

        mockMvc.perform(get("/api/v1/products").param("category", "s-chao").param("includeFacets", "true").param("size", "1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.facets[?(@.value == '28 cm')].count").value(contains(2)))
                .andExpect(jsonPath("$.totalElements").value(2));
        mockMvc.perform(get("/api/v1/products").param("attribute", "" + large).param("inStock", "true")
                        .param("minPrice", "160000").param("maxPrice", "200000").param("includeFacets", "true"))
                .andExpect(status().isOk())
                .andExpect(names("Chảo gang"))
                .andExpect(jsonPath("$.facets[?(@.value == '28 cm')].count").value(contains(1)));
        mockMvc.perform(get("/api/v1/products").param("category", "s-chao")
                        .param("attribute", "" + large).param("sort", "price-asc"))
                .andExpect(status().isOk())
                .andExpect(names("Chảo nhiều cỡ", "Chảo gang"))
                .andExpect(jsonPath("$.items[0].matchingVariantIds", contains(firstLarge.getId().intValue())))
                .andExpect(jsonPath("$.items[0].priceRange.minPrice").value(170_000))
                .andExpect(jsonPath("$.items[0].priceRange.maxPrice").value(170_000))
                .andExpect(jsonPath("$.items[0].inStock").value(false));
        mockMvc.perform(get("/api/v1/products").param("category", "s-chao")
                        .param("attribute", "" + small))
                .andExpect(status().isOk()).andExpect(names("Chảo nhiều cỡ"))
                .andExpect(jsonPath("$.items[0].matchingVariantIds", contains(Math.toIntExact(firstSmall))))
                .andExpect(jsonPath("$.items[0].priceRange.minPrice").value(90_000));
        mockMvc.perform(get("/api/v1/products").param("category", "s-chao")
                        .param("attribute", "" + small, "" + large))
                .andExpect(status().isOk())
                .andExpect(names("Chảo gang", "Chảo nhiều cỡ"));
        mockMvc.perform(get("/api/v1/products").param("category", "s-chao")
                        .param("attribute", "" + small, "" + iron))
                .andExpect(status().isOk()).andExpect(names());
        list("attribute", "99999999").andExpect(status().isOk()).andExpect(names());
        search("S-SKU-28").andExpect(names("Chảo nhiều cỡ"));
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
    void shouldExportOnlyPurchasableCatalogDataForMerchantCenter() throws Exception {
        Product next = product(pans, "Chảo có ảnh", 125_000, 0);
        Product hidden = product(pans, "Chảo không công bố", 130_000, 3);
        for (Product item : new Product[]{next, hidden}) {
            jdbcTemplate.update("UPDATE dbo.products SET short_description = N'Chảo có tay cầm' WHERE id = ?", item.getId());
            jdbcTemplate.update("INSERT INTO dbo.product_media(product_id, url) VALUES (?, '/chao.jpg')", item.getId());
        }
        jdbcTemplate.update("UPDATE dbo.products SET status = 'INACTIVE' WHERE id = ?", hidden.getId());
        jdbcTemplate.update("UPDATE dbo.shop_settings SET is_ordering_open = 1 WHERE id = 1");
        Long variantId = jdbcTemplate.queryForObject("SELECT id FROM dbo.product_variants WHERE product_id = ?",
                Long.class, next.getId());

        mockMvc.perform(get("/api/v1/merchant/products").param("after", "" + (variantId - 1)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].title", contains("Chảo có ảnh")))
                .andExpect(jsonPath("$[0].price").value(125_000))
                .andExpect(jsonPath("$[0].inStock").value(false));
        jdbcTemplate.update("UPDATE dbo.shop_settings SET is_ordering_open = 0 WHERE id = 1");
        entityManager.clear();
        mockMvc.perform(get("/api/v1/merchant/products")).andExpect(status().isServiceUnavailable());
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

    private long insertId(String sql, Object... args) {
        return jdbcTemplate.queryForObject(sql, Long.class, args);
    }

    private long attributeValue(long attribute, String value, String slug) {
        return insertId("""
                INSERT INTO dbo.attribute_values(attribute_id, value, slug) OUTPUT INSERTED.id VALUES (?, ?, ?)
                """, attribute, value, slug);
    }

    private long assignAttribute(Product product, long attribute, long... values) {
        long assignment = insertId("""
                INSERT INTO dbo.product_attributes(product_id, attribute_id) OUTPUT INSERTED.id VALUES (?, ?)
                """, product.getId(), attribute);
        for (long value : values) {
            jdbcTemplate.update("""
                    INSERT INTO dbo.product_attribute_values(product_attribute_id, attribute_value_id) VALUES (?, ?)
                    """, assignment, value);
        }
        return assignment;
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
