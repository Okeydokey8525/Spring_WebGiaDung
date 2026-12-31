package vn.homestore.api.order;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;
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
import vn.homestore.api.inventory.domain.InventoryItem;
import vn.homestore.api.inventory.infrastructure.InventoryRepository;
import vn.homestore.api.order.api.SalesResponse;
import vn.homestore.api.order.application.SalesPeriod;
import vn.homestore.api.order.application.SalesService;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@Transactional
class SalesIntegrationTests {

    /** Far in the future, so orders other tests leave in the database never fall inside these periods. */
    private static final LocalDate TODAY = LocalDate.of(2099, 5, 20);

    @Autowired private WebApplicationContext context;
    @Autowired private SalesService salesService;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private CategoryRepository categoryRepository;
    @Autowired private ProductRepository productRepository;
    @Autowired private ProductVariantRepository variantRepository;
    @Autowired private InventoryRepository inventoryRepository;

    private ProductVariant pot;
    private ProductVariant towel;

    @BeforeEach
    void setUp() {
        Category category = categoryRepository.saveAndFlush(new Category("Cat Sales", "cat-sales"));
        pot = goods(category, "Nồi Đo Số Liệu", "noi-do-so-lieu", 2);
        towel = goods(category, "Khăn Đo Số Liệu", "khan-do-so-lieu", 50);
    }

    @Test
    void shouldCountOnlyConfirmedOrdersAndLeaveShippingOut() {
        order("2099-05-20T00:00", "CONFIRMED", "PENDING", pot, 1, 100_000);
        order("2099-05-18T23:59", "DELIVERED", "PAID", pot, 2, 100_000);
        order("2099-05-18T08:00", "SHIPPED", "PENDING", towel, 5, 20_000);
        order("2099-05-19T08:00", "PENDING", "PENDING", pot, 9, 100_000);
        order("2099-05-19T09:00", "CANCELLED", "REFUNDED", pot, 9, 100_000);

        SalesResponse month = salesService.summarize(SalesPeriod.MONTH, TODAY);

        assertThat(month.sales()).isEqualByComparingTo("400000");
        assertThat(month.refunded()).isEqualByComparingTo("0");
        assertThat(month.netSales()).isEqualByComparingTo(month.sales());
        assertThat(month.notPaid()).isEqualByComparingTo("200000");
        assertThat(month.orders()).isEqualTo(3);
        assertThat(month.cancelled()).isEqualTo(1);
        assertThat(month.bars()).hasSize(20);
        assertThat(month.bars().get(17).sales()).isEqualByComparingTo("300000");
        assertThat(month.bars().get(17).orders()).isEqualTo(2);
        assertThat(month.bars().get(18).sales()).isEqualByComparingTo("0");
        assertThat(month.bars().get(19).sales()).isEqualByComparingTo("100000");
        var day = salesService.summarize(SalesPeriod.DAY, TODAY);
        assertThat(day.bars()).hasSize(1);
        assertThat(day.bestSellers()).extracting(SalesResponse.BestSeller::name).containsExactly("Nồi Đo Số Liệu");
        assertThat(salesService.summarize(SalesPeriod.LAST_30_DAYS, TODAY).bars()).hasSize(30);
        jdbc.update("""
                INSERT INTO dbo.product_views(product_id, viewed_on, views) VALUES (?, ?, 3), (?, ?, 7)
                """, pot.getProductId(), TODAY, towel.getProductId(), TODAY.minusDays(1));
        assertThat(salesService.summarize(SalesPeriod.DAY, TODAY).totalProductViews()).isEqualTo(3);
        SalesResponse week = salesService.summarize(SalesPeriod.WEEK, TODAY);
        assertThat(week.totalProductViews()).isEqualTo(10);
        assertThat(week.mostViewed()).extracting(SalesResponse.ViewedProduct::id)
                .containsExactly(towel.getProductId(), pot.getProductId());
    }

    @Test
    void shouldSubtractOnlyCompletedMerchandiseRefundsAfterDiscounts() {
        String delivered = order("2099-05-20T00:00", "DELIVERED", "PAID", pot, 3, 95_000);
        jdbc.update("""
                UPDATE dbo.orders SET discount_amount = 10000, total_amount = 305000 WHERE order_number = ?
                """, delivered);
        refund(delivered, "2099-05-19T17:00", 50_000);
        refund(delivered, "2099-05-20T09:00", 15_000);
        refund(delivered, "2099-05-20T17:00", 10_000);
        jdbc.update("""
                INSERT INTO dbo.order_returns
                    (order_id, request_key, mode, status, inspected_at, completed_at, opened_by)
                SELECT id, NEWID(), 'REFUND', 'INSPECTED', '2099-05-20T01:00:00', NULL, 'test'
                FROM dbo.orders WHERE order_number = ?
                UNION ALL
                SELECT id, NEWID(), 'EXCHANGE', 'COMPLETED', '2099-05-20T01:00:00', '2099-05-20T01:10:00', 'test'
                FROM dbo.orders WHERE order_number = ?
                """, delivered, delivered);

        SalesResponse day = salesService.summarize(SalesPeriod.DAY, TODAY);

        assertThat(day.orders()).isEqualTo(1);
        assertThat(day.sales()).isEqualByComparingTo("275000");
        assertThat(day.refunded()).isEqualByComparingTo("65000");
        assertThat(day.netSales()).isEqualByComparingTo("210000");
        assertThat(day.bars().get(0).netSales()).isEqualByComparingTo(day.netSales());
    }

    @Test
    void shouldRecordRefundsInTheCompletionPeriodEvenWhenTheOrderIsOlder() {
        String delivered = order("2099-04-15T09:00", "DELIVERED", "PAID", towel, 4, 20_000);
        refund(delivered, "2099-04-30T16:59:59", 5_000);
        refund(delivered, "2099-04-30T17:00", 10_000);

        SalesResponse mayDay = salesService.summarize(SalesPeriod.DAY, LocalDate.of(2099, 5, 1));
        assertThat(mayDay.orders()).isZero();
        assertThat(mayDay.sales()).isEqualByComparingTo("0");
        assertThat(mayDay.refunded()).isEqualByComparingTo("10000");
        assertThat(mayDay.netSales()).isEqualByComparingTo("-10000");
        assertThat(mayDay.previousNetSales()).isEqualByComparingTo("-5000");

        SalesResponse year = salesService.summarize(SalesPeriod.YEAR, TODAY);
        assertThat(year.refunded()).isEqualByComparingTo("15000");
        assertThat(year.bars().get(3).netSales()).isEqualByComparingTo("75000");
        assertThat(year.bars().get(4).netSales()).isEqualByComparingTo("-10000");
        assertThat(year.netSales()).isEqualByComparingTo("65000");
    }

    @Test
    void shouldRankBestSellersByQuantityAndTellWhatIsLeft() {
        order("2099-05-18T08:00", "DELIVERED", "PAID", pot, 3, 100_000);
        order("2099-05-19T08:00", "SHIPPED", "PENDING", towel, 5, 20_000);

        var best = salesService.summarize(SalesPeriod.WEEK, TODAY).bestSellers();
        assertThat(best).extracting(SalesResponse.BestSeller::name).containsExactly("Khăn Đo Số Liệu", "Nồi Đo Số Liệu");
        assertThat(best.get(0).quantity()).isEqualTo(5);
        assertThat(best.get(0).runningLow()).isFalse();
        assertThat(best.get(1).left()).isEqualTo(2);
        assertThat(best.get(1).runningLow()).isTrue();

        Product archived = productRepository.findById(pot.getProductId()).orElseThrow();
        archived.archive();
        productRepository.saveAndFlush(archived);
        var gone = salesService.summarize(SalesPeriod.WEEK, TODAY).bestSellers().get(1);
        assertThat(gone.name()).isEqualTo("Nồi Đo Số Liệu");
        assertThat(gone.left()).isNull();
    }

    @Test
    void shouldCompareWithTheSameStretchOfThePreviousPeriod() {
        order("2099-05-02T08:00", "DELIVERED", "PAID", pot, 1, 100_000);
        order("2099-04-20T23:00", "DELIVERED", "PAID", pot, 1, 70_000);
        order("2099-04-21T00:00", "DELIVERED", "PAID", pot, 1, 5_000);

        assertThat(salesService.summarize(SalesPeriod.MONTH, TODAY).previousSales()).isEqualByComparingTo("70000");
        SalesResponse lastMonth = salesService.summarize(SalesPeriod.LAST_MONTH, TODAY);
        assertThat(lastMonth.sales()).isEqualByComparingTo("75000");
        assertThat(lastMonth.bars()).hasSize(30);

        SalesResponse year = salesService.summarize(SalesPeriod.YEAR, TODAY);
        assertThat(year.byMonth()).isTrue();
        assertThat(year.bars()).hasSize(5);
        assertThat(year.bars().get(3).sales()).isEqualByComparingTo("75000");
        assertThat(year.sales()).isEqualByComparingTo("175000");
    }

    @Test
    void shouldKeepPeriodsInsideTheirMonths() {
        var endOfMarch = SalesPeriod.MONTH.on(LocalDate.of(2027, 3, 31));
        assertThat(endOfMarch.previousFrom()).isEqualTo("2027-02-01");
        assertThat(endOfMarch.previousTo()).isEqualTo("2027-03-01");

        var firstOfJanuary = SalesPeriod.MONTH.on(LocalDate.of(2027, 1, 1));
        assertThat(firstOfJanuary.from()).isEqualTo("2027-01-01");
        assertThat(firstOfJanuary.previousFrom()).isEqualTo("2026-12-01");
        assertThat(firstOfJanuary.previousTo()).isEqualTo("2026-12-02");

        var leapDay = SalesPeriod.YEAR.on(LocalDate.of(2028, 2, 29));
        assertThat(leapDay.previousTo()).isEqualTo("2027-03-01");
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void shouldAnswerTheOwnerEvenWithUnknownPeriod() throws Exception {
        mvc().perform(get("/api/v1/admin/sales").param("period", "what"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.byMonth").value(false))
                .andExpect(jsonPath("$.refunded").isNumber())
                .andExpect(jsonPath("$.netSales").isNumber())
                .andExpect(jsonPath("$.previousNetSales").isNumber())
                .andExpect(jsonPath("$.bars[0].refunded").isNumber())
                .andExpect(jsonPath("$.to").value(LocalDate.now().toString()));
    }

    @Test
    @WithMockUser(roles = "CUSTOMER")
    void shouldKeepSalesFromCustomers() throws Exception {
        mvc().perform(get("/api/v1/admin/sales")).andExpect(status().isForbidden());
    }

    private MockMvc mvc() {
        return MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
    }

    private ProductVariant goods(Category category, String name, String slug, int stock) {
        Product product = productRepository.saveAndFlush(new Product(
                category.getId(), null, name, slug, null, null, ProductStatus.ACTIVE, null, null));
        ProductVariant variant = variantRepository.saveAndFlush(new ProductVariant(
                product.getId(), "SKU-" + slug, null, name, BigDecimal.valueOf(100_000), null, null, "VND",
                VariantStatus.ACTIVE, 0));
        inventoryRepository.saveAndFlush(new InventoryItem(variant.getId(), variant.getSku(), stock, 3, false));
        return variant;
    }

    /** Written straight to the tables because an order always takes the current time. The 30.000 fee must never count. */
    private String order(String at, String orderStatus, String payment, ProductVariant variant, int quantity, int price) {
        BigDecimal goods = BigDecimal.valueOf((long) quantity * price);
        String number = "TEST-" + Long.toString(System.nanoTime(), 36);
        jdbc.update("""
                INSERT INTO dbo.orders (order_number, customer_name, customer_phone, shipping_address_line1,
                    shipping_province, payment_status, order_status, subtotal, shipping_fee, shipping_fee_confirmed,
                    total_amount, created_at)
                VALUES (?, N'Khách Đo', '0900000009', N'Thôn 1', N'Thanh Hóa', ?, ?, ?, 30000, 1, ?, ?)
                """, number, payment, orderStatus, goods, goods.add(BigDecimal.valueOf(30_000)),
                LocalDateTime.parse(at));
        jdbc.update("""
                INSERT INTO dbo.order_items (order_id, variant_id, product_id, product_name, product_slug,
                    variant_title, sku, unit_price, quantity, line_total)
                SELECT o.id, v.id, p.id, p.name, p.slug, v.title, v.sku, ?, ?, ?
                FROM dbo.orders o, dbo.product_variants v JOIN dbo.products p ON p.id = v.product_id
                WHERE o.order_number = ? AND v.id = ?
                """, price, quantity, goods, number, variant.getId());
        return number;
    }

    private void refund(String number, String completedAtUtc, int amount) {
        LocalDateTime completedAt = LocalDateTime.parse(completedAtUtc);
        jdbc.update("""
                INSERT INTO dbo.order_returns
                    (order_id, request_key, mode, status, refund_amount, opened_at,
                     inspected_at, completed_at, opened_by)
                SELECT id, ?, 'REFUND', 'COMPLETED', ?, ?, ?, ?, 'test'
                FROM dbo.orders WHERE order_number = ?
                """, UUID.randomUUID().toString(), amount, completedAt.minusHours(2),
                completedAt.minusHours(1), completedAt, number);
    }
}
