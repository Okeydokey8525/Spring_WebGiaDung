package vn.homestore.api.order;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import vn.homestore.api.cart.api.AddToCartRequest;
import vn.homestore.api.cart.application.CartService;
import vn.homestore.api.catalog.category.domain.Category;
import vn.homestore.api.catalog.category.infrastructure.CategoryRepository;
import vn.homestore.api.catalog.product.domain.Product;
import vn.homestore.api.catalog.product.domain.ProductStatus;
import vn.homestore.api.catalog.product.infrastructure.ProductRepository;
import vn.homestore.api.catalog.variant.domain.ProductVariant;
import vn.homestore.api.catalog.variant.domain.VariantStatus;
import vn.homestore.api.catalog.variant.infrastructure.ProductVariantRepository;
import vn.homestore.api.common.error.ResourceConflictException;
import vn.homestore.api.inventory.domain.InventoryItem;
import vn.homestore.api.inventory.infrastructure.InventoryRepository;
import vn.homestore.api.order.api.CheckoutRequest;
import vn.homestore.api.order.api.OrderResponse;
import vn.homestore.api.order.application.OrderService;
import vn.homestore.api.order.domain.PaymentMethod;
import vn.homestore.api.shop.application.ShopSettingsService;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Real threads need committed data, so this class cannot roll back like the others.
 * It removes exactly the rows it created.
 */
@SpringBootTest
class OrderConcurrencyTests {

    private static final int THREADS = 6;

    @Autowired private OrderService orderService;
    @Autowired private CartService cartService;
    @Autowired private CategoryRepository categoryRepository;
    @Autowired private ProductRepository productRepository;
    @Autowired private ProductVariantRepository variantRepository;
    @Autowired private InventoryRepository inventoryRepository;
    @Autowired private ShopSettingsService shopSettingsService;
    @Autowired private JdbcTemplate jdbc;

    private boolean wasOrderingOpen;
    private String run;
    private Category category;
    private Product product;
    private ProductVariant variant;

    @BeforeEach
    void setUp() {
        wasOrderingOpen = shopSettingsService.isOrderingOpen();
        shopSettingsService.switchOrdering(true);
        run = "conc-" + UUID.randomUUID().toString().substring(0, 8);
        category = categoryRepository.save(new Category(run, run));
        product = productRepository.save(new Product(category.getId(), null, run, run,
                null, null, ProductStatus.ACTIVE, null, null));
        variant = variantRepository.save(new ProductVariant(product.getId(), run, null, "Một cỡ",
                BigDecimal.valueOf(100000), null, null, "VND", VariantStatus.ACTIVE, 0));
    }

    @AfterEach
    void tearDown() {
        shopSettingsService.switchOrdering(wasOrderingOpen);
        jdbc.update("DELETE FROM dbo.orders WHERE id IN (SELECT order_id FROM dbo.order_items WHERE product_id = ?)", product.getId());
        jdbc.update("DELETE FROM dbo.carts WHERE session_token LIKE ?", run + "%");
        jdbc.update("DELETE FROM dbo.inventory_items WHERE variant_id = ?", variant.getId());
        jdbc.update("DELETE FROM dbo.product_variants WHERE id = ?", variant.getId());
        jdbc.update("DELETE FROM dbo.products WHERE id = ?", product.getId());
        jdbc.update("DELETE FROM dbo.categories WHERE id = ?", category.getId());
    }

    @Test
    void shouldSellTheLastItemOnlyOnce() throws Exception {
        stock(1);
        IntStream.range(0, THREADS).forEach(i -> fillCart(run + i));

        List<OrderResponse> orders = checkoutTogether(i -> run + i, i -> null);

        assertThat(orders).hasSize(1);
        assertThat(currentStock()).isZero();
    }

    @Test
    void shouldCreateOneOrderWhenTheSameCheckoutIsSentRepeatedly() throws Exception {
        stock(10);
        fillCart(run);
        String key = UUID.randomUUID().toString();

        List<OrderResponse> orders = checkoutTogether(i -> run, i -> key);

        assertThat(orders).hasSize(THREADS);
        assertThat(orders).extracting(OrderResponse::orderNumber).containsOnly(orders.get(0).orderNumber());
        assertThat(currentStock()).isEqualTo(9);
    }

    @Test
    void shouldCreateOneOrderWhenBuyNowIsSentRepeatedly() throws Exception {
        stock(10);
        String key = UUID.randomUUID().toString();

        List<OrderResponse> orders = checkoutTogether(i -> null, i -> key, new CheckoutRequest.BuyNow(variant.getId(), 2));

        assertThat(orders).hasSize(THREADS);
        assertThat(orders).extracting(OrderResponse::orderNumber).containsOnly(orders.get(0).orderNumber());
        assertThat(currentStock()).isEqualTo(8);
    }

    @Test
    void shouldSellTheLastItemOnlyOnceWhenSeveralBuyNow() throws Exception {
        stock(1);

        List<OrderResponse> orders = checkoutTogether(i -> null, i -> null, new CheckoutRequest.BuyNow(variant.getId(), 1));

        assertThat(orders).hasSize(1);
        assertThat(currentStock()).isZero();
    }

    @Test
    void shouldLetSeveralNewGuestsAddToTheirCartsAtOnce() throws Exception {
        stock(100);
        int guests = 24;
        CountDownLatch start = new CountDownLatch(1);
        ExecutorService pool = Executors.newFixedThreadPool(THREADS);
        try {
            List<Future<?>> futures = new ArrayList<>();
            for (int i = 0; i < guests; i++) {
                String token = run + "-cart-" + i;
                futures.add(pool.submit(() -> {
                    start.await();
                    fillCart(token);
                    return null;
                }));
            }
            start.countDown();
            for (Future<?> future : futures) {
                future.get();
            }
        } finally {
            pool.shutdownNow();
        }

        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM dbo.cart_items WHERE variant_id = ?",
                Integer.class, variant.getId())).isEqualTo(guests);
    }

    private List<OrderResponse> checkoutTogether(
            java.util.function.IntFunction<String> token,
            java.util.function.IntFunction<String> key
    ) throws InterruptedException {
        return checkoutTogether(token, key, null);
    }

    private List<OrderResponse> checkoutTogether(
            java.util.function.IntFunction<String> token,
            java.util.function.IntFunction<String> key,
            CheckoutRequest.BuyNow buyNow
    ) throws InterruptedException {
        CountDownLatch start = new CountDownLatch(1);
        List<OrderResponse> created = new ArrayList<>();
        ExecutorService pool = Executors.newFixedThreadPool(THREADS);
        try {
            List<Future<OrderResponse>> futures = IntStream.range(0, THREADS).mapToObj(i -> pool.submit(() -> {
                start.await();
                return orderService.checkout(token.apply(i), null, "order-concurrency-test", new CheckoutRequest("Khách", null, "0912345678",
                        "Thôn 1", "Xã Thử", null, "Thanh Hóa", null, PaymentMethod.COD, key.apply(i), null, buyNow));
            })).toList();
            start.countDown();
            for (Future<OrderResponse> future : futures) {
                try {
                    created.add(future.get());
                } catch (ExecutionException ex) {
                    assertThat(ex.getCause()).isInstanceOf(ResourceConflictException.class);
                }
            }
        } finally {
            pool.shutdownNow();
        }
        return created;
    }

    private void stock(int quantity) {
        inventoryRepository.save(new InventoryItem(variant.getId(), variant.getSku(), quantity, 0, false));
    }

    private void fillCart(String token) {
        cartService.addItem(token, null, new AddToCartRequest(variant.getId(), 1));
    }

    private int currentStock() {
        return inventoryRepository.findByVariantId(variant.getId()).orElseThrow().getQuantityOnHand();
    }
}
