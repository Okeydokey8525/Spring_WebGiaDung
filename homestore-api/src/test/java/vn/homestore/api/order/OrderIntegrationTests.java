package vn.homestore.api.order;

import com.jayway.jsonpath.JsonPath;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;
import vn.homestore.api.cart.api.AddToCartRequest;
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
import vn.homestore.api.order.api.CheckoutRequest;
import vn.homestore.api.order.api.AdminPaymentReconciliationController.RecordPayment;
import vn.homestore.api.order.api.AdminFailedDeliveryController.Inspection;
import vn.homestore.api.order.api.AdminFailedDeliveryController.Item;
import vn.homestore.api.order.api.DeliveryPoint;
import vn.homestore.api.order.api.ManualOrderRequest;
import vn.homestore.api.order.api.OrderLookupRequest;
import vn.homestore.api.order.api.OrderReturnRequests;
import vn.homestore.api.order.domain.OrderReturn.Mode;
import vn.homestore.api.order.api.SaveShipmentsRequest;
import vn.homestore.api.order.api.SaveShipmentsRequest.Line;
import vn.homestore.api.order.api.UpdateOrderStatusRequest;
import vn.homestore.api.order.domain.OrderStatus;
import vn.homestore.api.order.domain.OrderSource;
import vn.homestore.api.order.domain.PaymentMethod;
import vn.homestore.api.order.domain.PaymentStatus;
import vn.homestore.api.order.domain.ShippingCarrier;
import vn.homestore.api.shop.infrastructure.ShopSettingsRepository;
import vn.homestore.api.shop.application.ShopSettingsService;

import java.math.BigDecimal;
import java.io.ByteArrayInputStream;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.UUID;
import java.util.zip.ZipInputStream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.startsWith;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@Transactional
class OrderIntegrationTests {

    private MockMvc mockMvc;

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private RequestCorrelationFilter correlationFilter;

    private final ObjectMapper objectMapper = JsonMapper.builder().build();

    @Autowired private CategoryRepository categoryRepository;
    @Autowired private ProductRepository productRepository;
    @Autowired private ProductVariantRepository productVariantRepository;
    @Autowired private InventoryRepository inventoryRepository;
    @Autowired private ShopSettingsService shopSettingsService;
    @Autowired private ShopSettingsRepository shopSettingsRepository;
    @Autowired private jakarta.persistence.EntityManager entityManager;
    private final java.util.Map<String, org.springframework.mock.web.MockHttpSession> checkoutSessions = new java.util.HashMap<>();

    private Product product;
    private ProductVariant variant;

    @BeforeEach
    void setUp() {
        this.mockMvc = MockMvcBuilders
                .webAppContextSetup(context)
                .addFilters(correlationFilter)
                .apply(springSecurity())
                .build();
        shopSettingsService.switchOrdering(true);

        Category category = categoryRepository.saveAndFlush(new Category("Cat Order", "cat-order"));
        product = productRepository.saveAndFlush(new Product(
                category.getId(), null, "Order Test Product", "order-test-product",
                "Short", "Full", ProductStatus.ACTIVE, "SEO", "SEO"
        ));

        variant = productVariantRepository.saveAndFlush(new ProductVariant(
                product.getId(), "SKU-ORDER-01", null, "Order Variant 1",
                BigDecimal.valueOf(250000), BigDecimal.valueOf(300000), null, "VND", VariantStatus.ACTIVE, 0
        ));

        inventoryRepository.saveAndFlush(new InventoryItem(variant.getId(), variant.getSku(), 20, 2, false));
    }

    @Test
    void shouldCheckoutSuccessfullyAndDeductStockAndClearCart() throws Exception {
        String sessionToken = "session-order-checkout-test";

        // 1. Add 3 items to cart
        AddToCartRequest addReq = new AddToCartRequest(variant.getId(), 3);
        mockMvc.perform(post("/api/v1/cart/items")
                        .with(csrf())
                        .header("X-Cart-Token", sessionToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(addReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.itemCount").value(3));

        // 2. Checkout
        CheckoutRequest checkoutReq = new CheckoutRequest(
                "Nguyễn Văn A",
                "nguyenvana@example.com",
                "0987654321",
                "123 Đường Lê Lợi",
                "Phường Bến Nghé",
                "Quận 1",
                "TP. Hồ Chí Minh",
                "Giao giờ hành chính",
                PaymentMethod.COD, null, null, null
        );

        MvcResult result = mockMvc.perform(post("/api/v1/checkout")
                        .with(csrf())
                        .header("X-Cart-Token", sessionToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(checkoutReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.orderNumber", startsWith("HS-")))
                .andExpect(jsonPath("$.customerName").value("Nguyễn Văn A"))
                .andExpect(jsonPath("$.customerEmail").value("nguyenvana@example.com"))
                .andExpect(jsonPath("$.orderStatus").value("PENDING"))
                .andExpect(jsonPath("$.paymentStatus").value("PENDING"))
                .andExpect(jsonPath("$.paymentMethod").value("COD"))
                .andExpect(jsonPath("$.subtotal").value(750000))
                .andExpect(jsonPath("$.totalAmount").value(750000))
                .andExpect(jsonPath("$.items", hasSize(1)))
                .andExpect(jsonPath("$.items[0].productName").value("Order Test Product"))
                .andExpect(jsonPath("$.items[0].sku").value("SKU-ORDER-01"))
                .andExpect(jsonPath("$.items[0].quantity").value(3))
                .andExpect(jsonPath("$.items[0].lineTotal").value(750000))
                .andReturn();

        String orderNumber = objectMapper.readTree(result.getResponse().getContentAsString()).get("orderNumber").asText();

        // 3. Verify stock has been deducted: 20 - 3 = 17
        InventoryItem inventory = inventoryRepository.findByVariantId(variant.getId()).orElseThrow();
        assertThat(inventory.getQuantityOnHand()).isEqualTo(17);

        // 4. Verify cart is now empty
        mockMvc.perform(get("/api/v1/cart")
                        .header("X-Cart-Token", sessionToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.itemCount").value(0))
                .andExpect(jsonPath("$.items", hasSize(0)));

        // 5. The order number alone reveals nothing; number + phone does
        mockMvc.perform(get("/api/v1/orders/{orderNumber}", orderNumber))
                .andExpect(status().isUnauthorized());
        lookup(orderNumber, "0911111111").andExpect(status().isNotFound());
        lookup(orderNumber.toLowerCase(), "+84 987 654 321")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.orderNumber").value(orderNumber))
                .andExpect(jsonPath("$.customerName").isEmpty())
                .andExpect(jsonPath("$.customerPhone").isEmpty())
                .andExpect(jsonPath("$.shippingAddressLine1").isEmpty());
    }

    @Test
    void shouldPlaceOnlySelectedCartLinesAndKeepDeliveryPointOnRetry() throws Exception {
        String token = "selected-cart-order";
        ProductVariant other = productVariantRepository.saveAndFlush(new ProductVariant(
                product.getId(), "SKU-ORDER-02", null, "Order Variant 2", BigDecimal.valueOf(90000),
                null, null, "VND", VariantStatus.ACTIVE, 1
        ));
        inventoryRepository.saveAndFlush(new InventoryItem(other.getId(), other.getSku(), 10, 0, false));
        addToCart(token, 2);
        String cart = body(mockMvc.perform(post("/api/v1/cart/items").with(csrf()).header("X-Cart-Token", token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(new AddToCartRequest(other.getId(), 1))))
                .andExpect(status().isOk()));
        long selected = ((Number) JsonPath.read(cart, "$.items[0].id")).longValue();
        CheckoutRequest request = new CheckoutRequest("Khách thử", null, "0912345678", "Thôn 1", "Xã Thử", null,
                "Thanh Hóa", null, PaymentMethod.COD, "selected-cart-retry-key", BigDecimal.valueOf(500000),
                null, List.of(selected), new DeliveryPoint(new BigDecimal("19.812345"), new BigDecimal("105.712345")));

        String order = body(checkout(token, request).andExpect(status().isCreated())
                .andExpect(jsonPath("$.items", hasSize(1)))
                .andExpect(jsonPath("$.items[0].sku").value(variant.getSku()))
                .andExpect(jsonPath("$.subtotal").value(500000))
                .andExpect(jsonPath("$.deliveryPoint.latitude").value(19.812345)));
        String orderNumber = JsonPath.read(order, "$.orderNumber");
        checkout(token, request).andExpect(status().isCreated()).andExpect(jsonPath("$.orderNumber").value(orderNumber));
        mockMvc.perform(get("/api/v1/cart").header("X-Cart-Token", token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items", hasSize(1)))
                .andExpect(jsonPath("$.items[0].sku").value(other.getSku()));
        assertThat(inventoryRepository.findByVariantId(variant.getId()).orElseThrow().getQuantityOnHand()).isEqualTo(18);
        assertThat(inventoryRepository.findByVariantId(other.getId()).orElseThrow().getQuantityOnHand()).isEqualTo(10);
    }

    @Test
    void shouldRejectCheckoutWhenCartIsEmpty() throws Exception {
        CheckoutRequest checkoutReq = new CheckoutRequest(
                "Trần Văn B",
                "tranvanb@example.com",
                "0912345678",
                "456 Đường CMT8",
                "Phường 10",
                "Quận 3",
                "TP. Hồ Chí Minh",
                null,
                PaymentMethod.BANK_TRANSFER, null, null, null
        );

        mockMvc.perform(post("/api/v1/checkout")
                        .with(csrf())
                        .header("X-Cart-Token", "empty-cart-session")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(checkoutReq)))
                .andExpect(status().isBadRequest());
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void shouldAllowAdminToUpdateOrderStatusAndRefundStockOnCancellation() throws Exception {
        String sessionToken = "session-order-cancel-test";

        // Add 4 items and checkout
        AddToCartRequest addReq = new AddToCartRequest(variant.getId(), 4);
        mockMvc.perform(post("/api/v1/cart/items")
                        .with(csrf())
                        .header("X-Cart-Token", sessionToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(addReq)))
                .andExpect(status().isOk());

        CheckoutRequest checkoutReq = new CheckoutRequest(
                "Lê Thị C", "lethic@example.com", "0909090909",
                "789 Điện Biên Phủ", "Phường 25", "Bình Thạnh", "TP. Hồ Chí Minh",
                null, PaymentMethod.COD, null, null, null
        );

        MvcResult result = mockMvc.perform(post("/api/v1/checkout")
                        .with(csrf())
                        .header("X-Cart-Token", sessionToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(checkoutReq)))
                .andExpect(status().isCreated())
                .andReturn();

        Long orderId = objectMapper.readTree(result.getResponse().getContentAsString()).get("id").asLong();

        // Stock after checkout: 20 - 4 = 16
        InventoryItem inventory = inventoryRepository.findByVariantId(variant.getId()).orElseThrow();
        assertThat(inventory.getQuantityOnHand()).isEqualTo(16);

        // Admin cancels the order -> Stock should be refunded back to 20
        UpdateOrderStatusRequest updateReq = new UpdateOrderStatusRequest(OrderStatus.CANCELLED, PaymentStatus.FAILED);
        mockMvc.perform(put("/api/v1/admin/orders/{id}/status", orderId)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updateReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.orderStatus").value("CANCELLED"))
                .andExpect(jsonPath("$.paymentStatus").value("FAILED"));

        InventoryItem inventoryRefunded = inventoryRepository.findByVariantId(variant.getId()).orElseThrow();
        assertThat(inventoryRefunded.getQuantityOnHand()).isEqualTo(20);
    }

    @Test
    void shouldCheckoutWithoutEmailAndDistrictAndLeaveShippingFeeUnconfirmed() throws Exception {
        addToCart("session-no-email", 1);
        checkout("session-no-email", request("0912 345 678", null, null))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.customerEmail").doesNotExist())
                .andExpect(jsonPath("$.shippingDistrict").doesNotExist())
                .andExpect(jsonPath("$.customerPhone").value("0912345678"))
                .andExpect(jsonPath("$.shippingFeeConfirmed").value(false));
    }

    @Test
    void shouldRejectInvalidPhone() throws Exception {
        addToCart("session-bad-phone", 1);
        checkout("session-bad-phone", request("12345", null, null)).andExpect(status().isBadRequest());
        assertThat(stock()).isEqualTo(20);
    }

    @Test
    void shouldReturnSameOrderWhenCheckoutKeyIsRepeated() throws Exception {
        String key = "0f9e7f6a-1111-4222-8333-abcdefabcdef";
        addToCart("session-repeat", 2);
        String first = body(checkout("session-repeat", request("0912345678", key, null)).andExpect(status().isCreated()));
        String second = body(checkout("session-repeat", request("0912345678", key, null)).andExpect(status().isCreated()));

        assertThat(objectMapper.readTree(second).get("orderNumber")).isEqualTo(objectMapper.readTree(first).get("orderNumber"));
        checkout("session-other-buyer", request("0912345678", key, null))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.customerPhone").doesNotExist());
        assertThat(stock()).isEqualTo(18);
    }

    @Test
    void shouldUseCurrentPriceAndStopWhenCustomerSawAnotherOne() throws Exception {
        addToCart("session-price", 1);
        variant.update(variant.getSku(), null, variant.getTitle(), BigDecimal.valueOf(280000), null, null, null, null, null);
        productVariantRepository.saveAndFlush(variant);

        checkout("session-price", request("0912345678", null, BigDecimal.valueOf(250000))).andExpect(status().isConflict());
        checkout("session-price", request("0912345678", null, BigDecimal.valueOf(280000)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.subtotal").value(280000));
    }

    @Test
    void shouldRejectCheckoutWhenVariantIsNoLongerSold() throws Exception {
        addToCart("session-archived", 1);
        variant.archive();
        productVariantRepository.saveAndFlush(variant);

        checkout("session-archived", request("0912345678", null, null)).andExpect(status().isConflict());
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void shouldNotReopenCancelledOrderOrReturnStockTwice() throws Exception {
        addToCart("session-reopen", 4);
        long id = orderId(checkout("session-reopen", request("0912345678", null, null)));

        changeStatus(id, OrderStatus.CANCELLED).andExpect(status().isOk());
        changeStatus(id, OrderStatus.PENDING).andExpect(status().isConflict());
        changeStatus(id, OrderStatus.CANCELLED).andExpect(status().isOk());
        assertThat(stock()).isEqualTo(20);
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void shouldLetAdminQuoteShippingFeeOnlyBeforeShipping() throws Exception {
        addToCart("session-fee", 1);
        long id = orderId(checkout("session-fee", request("0912345678", null, null)));

        quoteFee(id, "-1").andExpect(status().isBadRequest());
        quoteFee(id, "30000")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.shippingFeeConfirmed").value(true))
                .andExpect(jsonPath("$.totalAmount").value(280000));

        changeStatus(id, OrderStatus.SHIPPED).andExpect(status().isOk());
        quoteFee(id, "0").andExpect(status().isConflict());
    }

    @Test
    void shouldRefuseNewOrdersWhileOrderingIsClosed() throws Exception {
        String key = "khoa-dong-cua-0123456789";
        addToCart("session-closed", 1);
        String placed = JsonPath.read(body(checkout("session-closed", request("0912345678", key, null))
                .andExpect(status().isCreated())), "$.orderNumber");
        addToCart("session-closed", 1);
        shopSettingsService.switchOrdering(false);

        checkout("session-closed", request("0912345678", null, null))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail", containsString("không nhận đơn")));
        // The answer to the first click was lost, so the phone sends the same order again.
        checkout("session-closed", request("0912345678", key, null))
                .andExpect(jsonPath("$.orderNumber").value(placed));
        lookup(placed, "0912345678").andExpect(status().isOk());
        assertThat(stock()).isEqualTo(19);
    }

    @Test
    void shouldBuyOneItemDirectlyAndLeaveTheCartAlone() throws Exception {
        String token = "session-buy-now";
        addToCart(token, 3);
        preview(variant.getId(), "2")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.itemCount").value(2))
                .andExpect(jsonPath("$.subtotal").value(500000))
                .andExpect(jsonPath("$.items[0].productName").value("Order Test Product"));

        String key = "buy-now-0123456789";
        CheckoutRequest buyTwo = request("0912345678", key, BigDecimal.valueOf(500000),
                new CheckoutRequest.BuyNow(variant.getId(), 2));
        String placed = JsonPath.read(checkout(token, buyTwo)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.items", hasSize(1)))
                .andExpect(jsonPath("$.items[0].quantity").value(2))
                .andExpect(jsonPath("$.subtotal").value(500000))
                .andReturn().getResponse().getContentAsString(), "$.orderNumber");
        checkout(token, buyTwo).andExpect(jsonPath("$.orderNumber").value(placed));

        assertThat(stock()).isEqualTo(18);
        mockMvc.perform(get("/api/v1/cart").header("X-Cart-Token", token))
                .andExpect(jsonPath("$.itemCount").value(3));
    }

    @Test
    void shouldRefuseToBuyDirectlyWhatIsNotForSale() throws Exception {
        CheckoutRequest.BuyNow one = new CheckoutRequest.BuyNow(variant.getId(), 1);
        checkout(null, request("0912345678", null, null, new CheckoutRequest.BuyNow(variant.getId(), 21)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail", containsString("không còn đủ hàng")));
        checkout(null, request("0912345678", null, BigDecimal.ONE, one)).andExpect(status().isConflict());
        checkout(null, request("0912345678", null, null, new CheckoutRequest.BuyNow(variant.getId(), 0)))
                .andExpect(status().isBadRequest());
        checkout(null, request("0912345678", null, null, new CheckoutRequest.BuyNow(0L, 1)))
                .andExpect(status().isNotFound());
        preview(variant.getId(), "0").andExpect(status().isBadRequest());
        preview(variant.getId(), "nhiều").andExpect(status().isBadRequest());

        shopSettingsService.switchOrdering(false);
        checkout(null, request("0912345678", null, null, one)).andExpect(status().isConflict());
        shopSettingsService.switchOrdering(true);

        entityManager.createQuery("update Product p set p.status = :draft where p.id = :id")
                .setParameter("draft", ProductStatus.DRAFT).setParameter("id", product.getId()).executeUpdate();
        entityManager.clear();
        checkout(null, request("0912345678", null, null, one)).andExpect(status().isNotFound());
        preview(variant.getId(), "1").andExpect(status().isNotFound());
        assertThat(stock()).isEqualTo(20);
    }

    private ResultActions preview(Long variantId, String quantity) throws Exception {
        return mockMvc.perform(get("/api/v1/checkout/item")
                .param("variantId", String.valueOf(variantId)).param("quantity", quantity));
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void shouldTellWhereToPayOnlyWhenTheAmountIsFinal() throws Exception {
        var settings = shopSettingsRepository.lockSettings().orElseThrow();
        settings.updateBank("Ngân hàng Thử", "00112233", "NGUYEN VAN THU", null);
        shopSettingsRepository.saveAndFlush(settings);
        long transfer = placeOrder("session-transfer", PaymentMethod.BANK_TRANSFER);
        long cash = placeOrder("session-cash", PaymentMethod.COD);

        getOrder(transfer).andExpect(jsonPath("$.transferTo").isEmpty());
        quoteFee(transfer, "30000").andExpect(jsonPath("$.transferTo").isEmpty());
        confirm(transfer, "30000")
                .andExpect(jsonPath("$.transferTo.accountNumber").value("00112233"))
                .andExpect(jsonPath("$.transferTo.bankName").value("Ngân hàng Thử"));
        confirm(cash, "30000").andExpect(jsonPath("$.transferTo").isEmpty());

        changeStatus(transfer, OrderStatus.CANCELLED).andExpect(jsonPath("$.transferTo").isEmpty());
    }

    @Test
    @WithMockUser(roles = "CUSTOMER")
    void shouldForbidCustomerFromQuotingShippingFee() throws Exception {
        quoteFee(1, "0").andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void shouldConfirmOrderAndFeeTogether() throws Exception {
        addToCart("session-confirm", 1);
        long id = orderId(checkout("session-confirm", request("0912345678", null, null)));

        confirm(id, "-1").andExpect(status().isBadRequest());
        confirm(id, "30000")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.orderStatus").value("CONFIRMED"))
                .andExpect(jsonPath("$.shippingFeeConfirmed").value(true))
                .andExpect(jsonPath("$.totalAmount").value(280000));
        confirm(id, "30000").andExpect(status().isOk()).andExpect(jsonPath("$.totalAmount").value(280000));
        confirm(id, "50000").andExpect(status().isConflict());

        changeStatus(id, OrderStatus.CANCELLED).andExpect(status().isOk());
        confirm(id, "30000")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail", containsString("đã hủy")));
        assertThat(stock()).isEqualTo(20);
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void shouldPutOrdersThatNeedWorkFirstAndLongestWaitingOnTop() throws Exception {
        // Words nobody else uses, so orders already in the test database stay out of the result.
        long sent = namedOrder("Đặng Zuka Một", "0933000001");
        long older = namedOrder("Đặng Zuka Hai", "0933000002");
        long confirmed = namedOrder("Đặng Zuka Ba", "0933000003");
        long refund = namedOrder("Đặng Zuka Bốn", "0933000004");
        long newer = namedOrder("Đặng Zuka Năm", "0933000005");
        confirm(sent, "0");
        changeStatus(sent, OrderStatus.SHIPPED).andExpect(status().isOk());
        confirm(confirmed, "0");
        confirm(refund, "0").andExpect(status().isOk());
        changeStatus(refund, OrderStatus.SHIPPED).andExpect(status().isOk());
        recordPayment(refund, 0, 250_000, "COD-trước-hủy").andExpect(status().isOk());
        long refundItem = objectMapper.readTree(body(getOrder(refund))).get("items").get(0).get("id").asLong();
        failedDelivery(refund, "report", null).andExpect(status().isOk());
        board("dang zuka", "returning").andExpect(jsonPath("$.items[0].stage").value("RETURNING"));
        assertThat(stock()).isEqualTo(15);
        failedDelivery(refund, "receive", null).andExpect(status().isOk());
        failedDelivery(refund, "inspection", new Inspection(null, List.of(new Item(refundItem, 1, 0))))
                .andExpect(status().isOk());

        board("dang zuka", "todo")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[*].id", contains(
                        (int) older, (int) newer, (int) confirmed, (int) refund)))
                .andExpect(jsonPath("$.items[*].stage", contains("CALL", "CALL", "SEND", "REFUND")))
                .andExpect(jsonPath("$.items[0].goods").value("Order Test Product ×1"))
                .andExpect(jsonPath("$.total").value(4))
                .andExpect(jsonPath("$.counts.call").value(2))
                .andExpect(jsonPath("$.counts.send").value(1))
                .andExpect(jsonPath("$.counts.refund").value(1))
                .andExpect(jsonPath("$.counts.shipping").value(1));
        board("dang zuka", "shipping").andExpect(jsonPath("$.items[*].id", contains((int) sent)));
        board("+84 933 000 005", "all").andExpect(jsonPath("$.items[*].id", contains((int) newer)));
        mockMvc.perform(get("/api/v1/admin/orders/board").param("q", "dang zuka").param("page", "1").param("size", "3"))
                .andExpect(jsonPath("$.items[*].id", contains((int) refund)));

        // Money given back: the order leaves the to-do list, and stock is not returned twice.
        changeStatus(refund, OrderStatus.CANCELLED, PaymentStatus.REFUNDED).andExpect(status().isOk());
        board("dang zuka", "todo").andExpect(jsonPath("$.counts.refund").value(0));
        assertThat(stock()).isEqualTo(16);
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void shouldOnlyRestockInspectedSellableQuantitiesForFailedDelivery() throws Exception {
        var second = extraVariant("SKU-FAILED-02", 190_000, 8);
        var created = objectMapper.readTree(body(createManual(manual(UUID.randomUUID(), OrderSource.PHONE,
                PaymentMethod.COD, 30_000,
                new ManualOrderRequest.Line(variant.getId(), 3, BigDecimal.valueOf(250_000)),
                new ManualOrderRequest.Line(second.getId(), 2, BigDecimal.valueOf(190_000))))
                .andExpect(status().isCreated())));
        long id = created.get("id").asLong();
        long firstItem = created.get("items").get(0).get("id").asLong();
        long secondItem = created.get("items").get(1).get("id").asLong();
        String number = created.get("orderNumber").asText();
        var correct = new Inspection("Vỡ một món và thiếu một món", List.of(
                new Item(firstItem, 2, 1), new Item(secondItem, 1, 0)));

        failedDelivery(id, "report", null).andExpect(status().isConflict());
        changeStatus(id, OrderStatus.SHIPPED).andExpect(status().isOk());
        changeStatus(id, OrderStatus.CANCELLED).andExpect(status().isConflict());
        mockMvc.perform(put("/api/v1/admin/orders/{id}/failed-delivery/report", id))
                .andExpect(status().isForbidden());
        failedDelivery(id, "report", null).andExpect(status().isOk())
                .andExpect(jsonPath("$.reportedAt").isNotEmpty());
        failedDelivery(id, "report", null).andExpect(status().isOk());
        getOrder(id).andExpect(jsonPath("$.orderStatus").value("CANCELLED"))
                .andExpect(jsonPath("$.paymentStatus").value("PENDING"));
        board(number, "returning").andExpect(jsonPath("$.total").value(1))
                .andExpect(jsonPath("$.counts.returning").value(1));
        assertThat(stock()).isEqualTo(17);
        failedDelivery(id, "inspection", correct).andExpect(status().isConflict());
        failedDelivery(id, "receive", null).andExpect(status().isOk())
                .andExpect(jsonPath("$.receivedAt").isNotEmpty());
        failedDelivery(id, "receive", null).andExpect(status().isOk());
        failedDelivery(id, "inspection", new Inspection(null,
                List.of(new Item(firstItem, 2, 2), new Item(secondItem, 1, 0))))
                .andExpect(status().isBadRequest());
        failedDelivery(id, "inspection", new Inspection(null,
                List.of(new Item(firstItem, 2, 1), new Item(firstItem, 1, 0))))
                .andExpect(status().isBadRequest());
        failedDelivery(id, "inspection", new Inspection(null,
                List.of(new Item(firstItem, 2, 1), new Item(Long.MAX_VALUE, 1, 0))))
                .andExpect(status().isBadRequest());
        failedDelivery(id, "inspection", new Inspection(null,
                List.of(new Item(firstItem, null, 1), new Item(secondItem, 1, 0))))
                .andExpect(status().isBadRequest());
        assertThat(stock()).isEqualTo(17);
        assertThat(inventoryRepository.findByVariantId(second.getId()).orElseThrow().getQuantityOnHand()).isEqualTo(6);

        failedDelivery(id, "inspection", correct).andExpect(status().isOk())
                .andExpect(jsonPath("$.inspectedAt").isNotEmpty())
                .andExpect(jsonPath("$.items[0].sellableQuantity").value(2))
                .andExpect(jsonPath("$.items[0].damagedQuantity").value(1))
                .andExpect(jsonPath("$.items[1].sellableQuantity").value(1));
        failedDelivery(id, "inspection", new Inspection(correct.note(), List.of(correct.items().get(1), correct.items().get(0))))
                .andExpect(status().isOk());
        failedDelivery(id, "inspection", new Inspection("Thay đổi", correct.items()))
                .andExpect(status().isConflict());
        changeStatus(id, OrderStatus.CANCELLED).andExpect(status().isOk());
        board(number, "returning").andExpect(jsonPath("$.total").value(0));
        board(number, "cancelled").andExpect(jsonPath("$.items[0].stage").value("CANCELLED"));
        assertThat(stock()).isEqualTo(19);
        assertThat(inventoryRepository.findByVariantId(second.getId()).orElseThrow().getQuantityOnHand()).isEqualTo(7);
        mockMvc.perform(get("/api/v1/admin/orders/{id}/failed-delivery", id))
                .andExpect(status().isOk()).andExpect(jsonPath("$.note").value(correct.note()));
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void shouldSavePrintAndHandOverSeveralOrdersWithoutChangingPaymentOrStock() throws Exception {
        long cash = placeOrder("batch-cash", PaymentMethod.COD);
        long transfer = placeOrder("batch-transfer", PaymentMethod.BANK_TRANSFER);
        confirm(cash, "30000").andExpect(status().isOk());
        confirm(transfer, "0").andExpect(status().isOk());
        var draft = new Line(cash, 0, ShippingCarrier.GHN, null, "GHN-WORK-01");

        mockMvc.perform(put("/api/v1/admin/orders/shipments").contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new SaveShipmentsRequest(List.of(draft), null, false))))
                .andExpect(status().isForbidden());
        shipments(List.of(draft), null, false).andExpect(status().isNoContent());
        getOrder(cash).andExpect(jsonPath("$.orderStatus").value("CONFIRMED"));
        board("GHN-WORK-01", "send").andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].shipment.trackingCode").value("GHN-WORK-01"));
        mockMvc.perform(get("/api/v1/admin/orders/packing").param("ids", cash + "," + transfer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.orders[0].codAmount").value(280000))
                .andExpect(jsonPath("$.orders[0].items[0].sku").value("SKU-ORDER-01"))
                .andExpect(jsonPath("$.orders[0].items[0].quantity").value(1))
                .andExpect(jsonPath("$.orders[1].codAmount").isEmpty());

        UUID batch = UUID.randomUUID();
        List<Line> lines = List.of(new Line(cash, 1, ShippingCarrier.GHN, null, "GHN-WORK-01"),
                new Line(transfer, 0, ShippingCarrier.VIETTEL_POST, null, "VTP-WORK-02"));
        shipments(lines, batch, false).andExpect(status().isConflict());
        getOrder(cash).andExpect(jsonPath("$.orderStatus").value("CONFIRMED"));

        shipments(lines, batch, true).andExpect(status().isNoContent());
        shipments(lines, batch, true).andExpect(status().isNoContent());
        shipments(List.of(lines.get(0)), batch, false).andExpect(status().isConflict());
        getOrder(cash).andExpect(jsonPath("$.orderStatus").value("SHIPPED")).andExpect(jsonPath("$.paymentStatus").value("PENDING"));
        getOrder(transfer).andExpect(jsonPath("$.orderStatus").value("SHIPPED")).andExpect(jsonPath("$.paymentStatus").value("PENDING"));
        assertThat(stock()).isEqualTo(18);
        board("GHN-WORK-01", "send").andExpect(jsonPath("$.total").value(0));
        mockMvc.perform(get("/api/v1/admin/orders/packing").param("batch", batch.toString()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.orders", hasSize(2)))
                .andExpect(jsonPath("$.orders[1].shipment.trackingCode").value("VTP-WORK-02"));
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void shouldValidateTheWholeBatchAndAllowSelfDeliveryWithoutACode() throws Exception {
        long first = placeOrder("rejected-shipments-first", PaymentMethod.COD);
        long second = placeOrder("rejected-shipments-second", PaymentMethod.COD);
        confirm(first, "0").andExpect(status().isOk());

        Line self = new Line(first, 0, ShippingCarrier.SELF, null, null);
        Line missing = new Line(second, 0, ShippingCarrier.JT, null, null);
        shipments(List.of(self, missing), UUID.randomUUID(), false).andExpect(status().isConflict());
        mockMvc.perform(get("/api/v1/admin/orders/{id}/shipment", first))
                .andExpect(status().isOk()).andExpect(jsonPath("$.carrier").isEmpty());

        confirm(second, "0").andExpect(status().isOk());
        shipments(List.of(self, missing), UUID.randomUUID(), false).andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail", containsString("chưa có mã vận đơn")));
        shipments(List.of(self), UUID.randomUUID(), false).andExpect(status().isNoContent());
        shipments(List.of(new Line(first, 0, ShippingCarrier.GHN, null, "GHN-STALE")), null, false)
                .andExpect(status().isConflict());
        getOrder(first).andExpect(jsonPath("$.orderStatus").value("SHIPPED"));
        getOrder(second).andExpect(jsonPath("$.orderStatus").value("CONFIRMED"));
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void shouldWeighPackageAndNameGoodsNotWeighedYet() throws Exception {
        addToCart("session-weight", 3);
        long id = orderId(checkout("session-weight", request("0912345678", null, null)));

        weigh(id).andExpect(jsonPath("$.grams").value(0))
                .andExpect(jsonPath("$.notWeighed", contains("Order Test Product")));

        product.describePackage(1200, null, null, null);
        productRepository.saveAndFlush(product);
        weigh(id).andExpect(jsonPath("$.grams").value(3600)).andExpect(jsonPath("$.notWeighed", hasSize(0)));
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void shouldInspectBeforeRestockingAndRecordOnlyAPartialRefund() throws Exception {
        addToCart("return-refund", 3);
        long order = orderId(checkout("return-refund", request("0912345678", null, null)));
        long item = objectMapper.readTree(body(getOrder(order))).get("items").get(0).get("id").asLong();
        var request = new OrderReturnRequests.Open(UUID.randomUUID(), Mode.REFUND, "Khách trả hai món",
                List.of(new OrderReturnRequests.Quantity(item, 2)));
        openReturn(order, request).andExpect(status().isConflict());
        confirm(order, "30000").andExpect(status().isOk());
        changeStatus(order, OrderStatus.DELIVERED).andExpect(status().isOk());
        mockMvc.perform(post("/api/v1/admin/orders/{id}/returns", order).contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request))).andExpect(status().isForbidden());

        long ticket = returnId(openReturn(order, request).andExpect(status().isOk())
                .andExpect(jsonPath("$.tickets[0].status").value("OPEN"))
                .andExpect(jsonPath("$.items[0].remaining").value(1)));
        openReturn(order, request).andExpect(status().isOk()).andExpect(jsonPath("$.tickets", hasSize(1)));
        openReturn(order, new OrderReturnRequests.Open(UUID.randomUUID(), Mode.REFUND, null,
                List.of(new OrderReturnRequests.Quantity(item, 2)))).andExpect(status().isConflict());
        assertThat(stock()).isEqualTo(17);
        putReturn(order, ticket, "refund", new OrderReturnRequests.Refund(BigDecimal.valueOf(125_000)))
                .andExpect(status().isConflict());
        putReturn(order, ticket, "inspection", new OrderReturnRequests.Inspection(List.of(new OrderReturnRequests.Restock(item, 3))))
                .andExpect(status().isBadRequest());
        assertThat(stock()).isEqualTo(17);

        var inspection = new OrderReturnRequests.Inspection(List.of(new OrderReturnRequests.Restock(item, 1)));
        putReturn(order, ticket, "inspection", inspection).andExpect(status().isOk())
                .andExpect(jsonPath("$.tickets[0].items[0].restockQuantity").value(1))
                .andExpect(jsonPath("$.tickets[0].refundLimit").isEmpty());
        putReturn(order, ticket, "refund", new OrderReturnRequests.Refund(BigDecimal.ZERO))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.detail", containsString("chờ tiền COD")));
        long receiptRevision = objectMapper.readTree(body(recordPayment(order, 0, 780_000, "COD-125")
                .andExpect(status().isOk()).andExpect(jsonPath("$.paymentStatus").value("PAID"))))
                .get("revision").asLong();
        putReturn(order, ticket, "inspection", inspection).andExpect(status().isOk())
                .andExpect(jsonPath("$.tickets[0].refundLimit").value(500_000));
        putReturn(order, ticket, "inspection", inspection).andExpect(status().isOk());
        assertThat(stock()).isEqualTo(18);
        putReturn(order, ticket, "refund", new OrderReturnRequests.Refund(BigDecimal.valueOf(500_001)))
                .andExpect(status().isBadRequest());
        var partial = new OrderReturnRequests.Refund(BigDecimal.valueOf(125_000));
        putReturn(order, ticket, "refund", partial).andExpect(status().isOk())
                .andExpect(jsonPath("$.tickets[0].status").value("COMPLETED"))
                .andExpect(jsonPath("$.refundedTotal").value(125_000));
        putReturn(order, ticket, "refund", partial).andExpect(status().isOk())
                .andExpect(jsonPath("$.refundedTotal").value(125_000));
        getOrder(order).andExpect(jsonPath("$.paymentStatus").value("PAID"))
                .andExpect(jsonPath("$.totalAmount").value(780_000));
        assertThat(stock()).isEqualTo(18);

        String number = objectMapper.readTree(body(getOrder(order))).get("orderNumber").asText();
        recordPayment(order, receiptRevision, 780_000, "COD-125").andExpect(status().isOk())
                .andExpect(jsonPath("$.revision").value(receiptRevision))
                .andExpect(jsonPath("$.expectedNet").value(655_000))
                .andExpect(jsonPath("$.actualNet").value(655_000))
                .andExpect(jsonPath("$.difference").value(0))
                .andExpect(jsonPath("$.status").value("MATCHED"));
        reconciliation(number, "COD", "MATCHED").andExpect(jsonPath("$.total").value(1));
    }

    @Test
    @WithMockUser(authorities = {"ROLE_STAFF", "PART_ORDERS"})
    void shouldDeliverCodWithoutMarkingPaidAndSettleOnlyThroughReconciliation() throws Exception {
        long id = placeOrder("cod-awaiting-remittance", PaymentMethod.COD);
        String number = objectMapper.readTree(body(getOrder(id))).get("orderNumber").asText();
        confirm(id, "30000").andExpect(status().isOk());
        recordPayment(id, 0, 280_000, null).andExpect(status().isConflict());
        changeStatus(id, OrderStatus.SHIPPED).andExpect(status().isOk());
        mockMvc.perform(get("/api/v1/admin/orders/packing").param("ids", String.valueOf(id)))
                .andExpect(jsonPath("$.orders[0].codAmount").value(280_000));
        assertWaitingForCod(number, 0);
        changeStatus(id, OrderStatus.DELIVERED, PaymentStatus.PAID).andExpect(status().isConflict());
        getOrder(id).andExpect(jsonPath("$.orderStatus").value("SHIPPED"));
        changeStatus(id, OrderStatus.DELIVERED).andExpect(status().isOk())
                .andExpect(jsonPath("$.orderStatus").value("DELIVERED"))
                .andExpect(jsonPath("$.paymentStatus").value("PENDING"));
        assertWaitingForCod(number, 1);
        board(number, "done").andExpect(status().isOk()).andExpect(jsonPath("$.items[0].stage").value("DONE"));
        mockMvc.perform(get("/api/v1/admin/orders/packing").param("ids", String.valueOf(id)))
                .andExpect(jsonPath("$.orders[0].orderStatus").value("DELIVERED"))
                .andExpect(jsonPath("$.orders[0].codAmount").isEmpty());

        long partial = receiptId(recordPayment(id, 0, 265_000, "GHN-001").andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("SHORT")).andExpect(jsonPath("$.difference").value(-15_000))
                .andExpect(jsonPath("$.paymentStatus").value("PENDING")));
        assertWaitingForCod(number, 1);
        changeStatus(id, OrderStatus.DELIVERED, PaymentStatus.PAID).andExpect(status().isConflict());
        recordPayment(id, 0, 280_000, null).andExpect(status().isConflict());
        long paid = receiptId(recordPayment(id, partial, 280_000, "GHN-002").andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("MATCHED")).andExpect(jsonPath("$.paymentStatus").value("PAID")));
        recordPayment(id, partial, 280_000, "GHN-002").andExpect(status().isOk())
                .andExpect(jsonPath("$.revision").value(paid));
        assertWaitingForCod(number, 0);
        getOrder(id).andExpect(jsonPath("$.orderStatus").value("DELIVERED"))
                .andExpect(jsonPath("$.paymentStatus").value("PAID"));
        long over = receiptId(recordPayment(id, paid, 285_000, "GHN-002-fix").andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("OVER")).andExpect(jsonPath("$.paymentStatus").value("PAID")));
        recordPayment(id, over, 270_000, "GHN-002-fix").andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("SHORT")).andExpect(jsonPath("$.paymentStatus").value("PENDING"));
        assertWaitingForCod(number, 1);
        assertThat(stock()).isEqualTo(19);
    }

    private void assertWaitingForCod(String number, int expected) throws Exception {
        entityManager.flush();
        mockMvc.perform(get("/api/v1/admin/orders/reconciliation").param("q", number).param("awaitingCod", "true"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.total").value(expected));
    }

    private long receiptId(ResultActions actions) throws Exception {
        return objectMapper.readTree(body(actions)).get("revision").asLong();
    }

    @Test
    @WithMockUser(authorities = {"ROLE_STAFF", "PART_ORDERS"})
    void shouldFindMissingAndDifferentReceiptsAndExportTheFilteredWorkbook() throws Exception {
        long transfer = placeOrder("reconcile-bank", PaymentMethod.BANK_TRANSFER);
        long cash = placeOrder("reconcile-cod", PaymentMethod.COD);
        String number = objectMapper.readTree(body(getOrder(transfer))).get("orderNumber").asText();
        reconciliation(number, "BANK_TRANSFER", "FEE_PENDING").andExpect(jsonPath("$.total").value(1));
        confirm(transfer, "20000").andExpect(status().isOk());
        confirm(cash, "10000").andExpect(status().isOk());
        reconciliation(number.toLowerCase(java.util.Locale.ROOT), "BANK_TRANSFER", "UNRECEIVED")
                .andExpect(jsonPath("$.total").value(1))
                .andExpect(jsonPath("$.items[0].difference").isEmpty());
        reconciliation(number, "COD", "").andExpect(jsonPath("$.total").value(0));
        mockMvc.perform(get("/api/v1/admin/orders/reconciliation").param("from", "2026-12-29").param("to", "2026-12-28"))
                .andExpect(status().isBadRequest());

        mockMvc.perform(put("/api/v1/admin/orders/reconciliation/{id}", transfer)
                .contentType(MediaType.APPLICATION_JSON).content("{\"revision\":0,\"received\":999}"))
                .andExpect(status().isForbidden());
        recordPayment(transfer, 0, -1, null).andExpect(status().isBadRequest());
        long revision = objectMapper.readTree(body(recordPayment(transfer, 0, 250_000, "=A1<&")
                .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("SHORT"))
                .andExpect(jsonPath("$.difference").value(-20_000)))).get("revision").asLong();
        recordPayment(transfer, 0, 250_000, "=A1<&").andExpect(status().isOk())
                .andExpect(jsonPath("$.revision").value(revision));
        recordPayment(transfer, 0, 300_000, null).andExpect(status().isConflict());
        recordPayment(transfer, revision, 300_000, "=A1<&").andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("OVER"))
                .andExpect(jsonPath("$.difference").value(30_000))
                .andExpect(jsonPath("$.paymentStatus").value("PENDING"));
        reconciliation(number, "BANK_TRANSFER", "SHORT").andExpect(jsonPath("$.total").value(0));
        reconciliation(number, "BANK_TRANSFER", "OVER").andExpect(jsonPath("$.total").value(1));

        var export = mockMvc.perform(get("/api/v1/admin/orders/reconciliation/export").param("q", number)
                        .param("method", "BANK_TRANSFER").param("status", "OVER"))
                .andExpect(status().isOk()).andReturn().getResponse();
        assertThat(export.getContentType()).isEqualTo("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
        assertThat(export.getHeader("Content-Disposition")).contains("attachment", ".xlsx");
        try (var zip = new ZipInputStream(new ByteArrayInputStream(export.getContentAsByteArray()))) {
            for (var entry = zip.getNextEntry(); entry != null; entry = zip.getNextEntry()) {
                if (entry.getName().equals("xl/worksheets/sheet1.xml")) {
                    String sheet = new String(zip.readAllBytes(), StandardCharsets.UTF_8);
                    assertThat(sheet).contains(number, "<c r=\"K2\"><v>30000</v></c>", "=A1&lt;&amp;")
                            .doesNotContain("<f>", "r=\"3\"");
                    return;
                }
            }
            throw new AssertionError("Missing worksheet");
        }
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void shouldReleaseCancelledQuantitiesAndExchangeOnlyAgainstAvailableReplacementStock() throws Exception {
        addToCart("return-exchange", 2);
        long order = orderId(checkout("return-exchange", request("0912345678", null, null)));
        long item = objectMapper.readTree(body(getOrder(order))).get("items").get(0).get("id").asLong();
        confirm(order, "0").andExpect(status().isOk());
        changeStatus(order, OrderStatus.DELIVERED).andExpect(status().isOk());
        var quantity = List.of(new OrderReturnRequests.Quantity(item, 2));
        long first = returnId(openReturn(order, new OrderReturnRequests.Open(UUID.randomUUID(), Mode.EXCHANGE, null, quantity))
                .andExpect(status().isOk()));
        putReturn(order, first, "cancel", null).andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].remaining").value(2));
        long ticket = returnId(openReturn(order, new OrderReturnRequests.Open(UUID.randomUUID(), Mode.EXCHANGE, null, quantity))
                .andExpect(status().isOk()));
        var replacement = productVariantRepository.saveAndFlush(new ProductVariant(
                product.getId(), "SKU-RETURN-EXCHANGE", null, "Replacement", BigDecimal.valueOf(250_000),
                null, null, "VND", VariantStatus.ACTIVE, 1));
        var stockRow = inventoryRepository.saveAndFlush(new InventoryItem(replacement.getId(), replacement.getSku(), 1, 2, false));
        var exchange = new OrderReturnRequests.Exchange(List.of(new OrderReturnRequests.Replacement(item, replacement.getSku())));
        putReturn(order, ticket, "exchange", exchange).andExpect(status().isConflict());
        putReturn(order, ticket, "inspection", new OrderReturnRequests.Inspection(List.of(new OrderReturnRequests.Restock(item, 0))))
                .andExpect(status().isOk());
        putReturn(order, ticket, "cancel", null).andExpect(status().isConflict());
        putReturn(order, ticket, "exchange", exchange).andExpect(status().isConflict());
        assertThat(inventoryRepository.findByVariantId(replacement.getId()).orElseThrow().getQuantityOnHand()).isEqualTo(1);
        stockRow.adjustOnHand(1);
        inventoryRepository.saveAndFlush(stockRow);
        mockMvc.perform(get("/api/v1/admin/orders/{id}/returns/sku", order).param("sku", replacement.getSku()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.available").value(2));
        putReturn(order, ticket, "exchange", exchange).andExpect(status().isOk())
                .andExpect(jsonPath("$.tickets[0].items[0].replacementSku").value(replacement.getSku()));
        putReturn(order, ticket, "exchange", exchange).andExpect(status().isOk())
                .andExpect(jsonPath("$.tickets[0].status").value("COMPLETED"));
        assertThat(stock()).isEqualTo(18);
        assertThat(inventoryRepository.findByVariantId(replacement.getId()).orElseThrow().getQuantityOnHand()).isZero();
    }

    @Test
    @WithMockUser(authorities = {"ROLE_STAFF", "PART_ORDERS", "PART_SALES"})
    void shouldEnterPhoneOrderWithTwoSkusAndReportItLikeAConfirmedWebOrder() throws Exception {
        var second = extraVariant("SKU-PHONE-02", 150_000, 8);
        var stock = inventoryRepository.findByVariantId(variant.getId()).orElseThrow();
        stock.reserve(2);
        inventoryRepository.saveAndFlush(stock);
        shopSettingsService.switchOrdering(false);

        mockMvc.perform(get("/api/v1/admin/orders/manual/items").param("q", "sku-order-01"))
                .andExpect(status().isOk()).andExpect(jsonPath("$[0].sku").value("SKU-ORDER-01"))
                .andExpect(jsonPath("$[0].price").value(250_000)).andExpect(jsonPath("$[0].available").value(18))
                .andExpect(jsonPath("$[0].costPrice").doesNotExist());
        var before = salesToday();
        var request = manual(UUID.randomUUID(), OrderSource.PHONE, PaymentMethod.COD, 30_000,
                new ManualOrderRequest.Line(variant.getId(), 2, BigDecimal.valueOf(250_000)),
                new ManualOrderRequest.Line(second.getId(), 1, BigDecimal.valueOf(150_000)));
        mockMvc.perform(post("/api/v1/admin/orders/manual").contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request))).andExpect(status().isForbidden());
        String response = body(createManual(request).andExpect(status().isCreated())
                .andExpect(jsonPath("$.source").value("PHONE")).andExpect(jsonPath("$.orderStatus").value("CONFIRMED"))
                .andExpect(jsonPath("$.paymentStatus").value("PENDING")).andExpect(jsonPath("$.userId").isEmpty())
                .andExpect(jsonPath("$.customerPhone").value("0912345678")).andExpect(jsonPath("$.shippingFeeConfirmed").value(true))
                .andExpect(jsonPath("$.subtotal").value(650_000)).andExpect(jsonPath("$.totalAmount").value(680_000))
                .andExpect(jsonPath("$.items[*].sku", contains("SKU-ORDER-01", "SKU-PHONE-02"))));
        long id = objectMapper.readTree(response).get("id").asLong();
        String number = objectMapper.readTree(response).get("orderNumber").asText();
        createManual(request).andExpect(status().isCreated()).andExpect(jsonPath("$.id").value(id));
        assertThat(stock()).isEqualTo(18);
        assertThat(inventoryRepository.findByVariantId(variant.getId()).orElseThrow().getReservedQuantity()).isEqualTo(2);
        assertThat(inventoryRepository.findByVariantId(second.getId()).orElseThrow().getQuantityOnHand()).isEqualTo(7);
        board(number, "send").andExpect(status().isOk()).andExpect(jsonPath("$.items[0].stage").value("SEND"))
                .andExpect(jsonPath("$.items[0].source").value("PHONE"));
        lookup(number, "0912345678").andExpect(status().isOk()).andExpect(jsonPath("$.totalAmount").value(680_000));
        reconciliation(number, "COD", "UNRECEIVED").andExpect(jsonPath("$.items[0].expectedNet").value(680_000));
        var after = salesToday();
        assertThat(after.get("sales").asLong()).isEqualTo(before.get("sales").asLong() + 650_000);
        assertThat(after.get("orders").asLong()).isEqualTo(before.get("orders").asLong() + 1);
        assertThat(after.get("notPaid").asLong()).isEqualTo(before.get("notPaid").asLong() + 650_000);
        changeStatus(id, OrderStatus.CANCELLED).andExpect(status().isOk());
        assertThat(stock()).isEqualTo(20);
        assertThat(inventoryRepository.findByVariantId(second.getId()).orElseThrow().getQuantityOnHand()).isEqualTo(8);
        assertThat(salesToday().get("sales").asLong()).isEqualTo(before.get("sales").asLong());
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void shouldCreateZaloTransferWithoutSharingCheckoutKeyOrPartiallyDeductingOnFailure() throws Exception {
        var second = extraVariant("SKU-ZALO-02", 149_000, 1);
        UUID key = UUID.randomUUID();
        var current = new ManualOrderRequest.Line(variant.getId(), 3, BigDecimal.valueOf(250_000));
        var tooMany = new ManualOrderRequest.Line(second.getId(), 2, BigDecimal.valueOf(149_000));
        createManual(manual(key, OrderSource.ZALO, PaymentMethod.BANK_TRANSFER, 0,
                current, tooMany)).andExpect(status().isConflict());
        entityManager.clear();
        assertThat(stock()).isEqualTo(20);
        createManual(manual(key, OrderSource.ZALO, PaymentMethod.BANK_TRANSFER, 0,
                new ManualOrderRequest.Line(variant.getId(), 3, BigDecimal.valueOf(249_000))))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.detail", containsString("Giá SKU")));
        createManual(manual(key, OrderSource.ZALO, PaymentMethod.VNPAY, 0, current)).andExpect(status().isBadRequest());
        createManual(manual(key, OrderSource.WEB, PaymentMethod.COD, 0, current)).andExpect(status().isBadRequest());
        createManual(manual(key, OrderSource.ZALO, PaymentMethod.BANK_TRANSFER, 0, current, current))
                .andExpect(status().isBadRequest());

        var request = manual(key, OrderSource.ZALO, PaymentMethod.BANK_TRANSFER, 0, current);
        String response = body(createManual(request).andExpect(status().isCreated())
                .andExpect(jsonPath("$.source").value("ZALO")).andExpect(jsonPath("$.paymentMethod").value("BANK_TRANSFER"))
                .andExpect(jsonPath("$.paymentStatus").value("PENDING")).andExpect(jsonPath("$.shippingFeeConfirmed").value(true))
                .andExpect(jsonPath("$.totalAmount").value(750_000)));
        long manualId = objectMapper.readTree(response).get("id").asLong();
        String number = objectMapper.readTree(response).get("orderNumber").asText();
        reconciliation(number, "BANK_TRANSFER", "UNRECEIVED").andExpect(jsonPath("$.total").value(1));
        assertThat(stock()).isEqualTo(17);
        long webId = orderId(checkout(null, request("0912345678", key.toString(), null,
                new CheckoutRequest.BuyNow(variant.getId(), 1))).andExpect(jsonPath("$.source").value("WEB")));
        assertThat(webId).isNotEqualTo(manualId);
        createManual(request).andExpect(status().isCreated()).andExpect(jsonPath("$.id").value(manualId));
        assertThat(stock()).isEqualTo(16);
    }

    private ProductVariant extraVariant(String sku, long price, int quantity) {
        ProductVariant extra = productVariantRepository.saveAndFlush(new ProductVariant(product.getId(), sku, null,
                "Loại kiểm tra", BigDecimal.valueOf(price), null, null, "VND", VariantStatus.ACTIVE, 1));
        inventoryRepository.saveAndFlush(new InventoryItem(extra.getId(), sku, quantity, 2, false));
        return extra;
    }

    private static ManualOrderRequest manual(UUID id, OrderSource source, PaymentMethod payment, long fee,
                                            ManualOrderRequest.Line... lines) {
        return new ManualOrderRequest(id, source, "Khách thử gọi shop", "+84 912 345 678", "Thôn thử",
                "Xã Thử", "Thanh Hóa", "Gọi khi tới", payment, BigDecimal.valueOf(fee), List.of(lines));
    }

    private ResultActions createManual(ManualOrderRequest request) throws Exception {
        return mockMvc.perform(post("/api/v1/admin/orders/manual").with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsString(request)));
    }

    private tools.jackson.databind.JsonNode salesToday() throws Exception {
        entityManager.flush();
        return objectMapper.readTree(body(mockMvc.perform(get("/api/v1/admin/sales").param("period", "day"))
                .andExpect(status().isOk())));
    }

    @Test
    @WithMockUser(roles = "CUSTOMER")
    void shouldKeepOrderBoardFromCustomers() throws Exception {
        board("", "todo").andExpect(status().isForbidden());
        weigh(1).andExpect(status().isForbidden());
        confirm(1, "0").andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/admin/orders/packing").param("ids", "1")).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/admin/orders/1/shipment")).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/admin/orders/1/returns")).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/admin/orders/1/failed-delivery")).andExpect(status().isForbidden());
        failedDelivery(1, "receive", null).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/admin/orders/reconciliation")).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/admin/orders/reconciliation/export")).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/admin/orders/manual/items").param("q", "SKU-ORDER-01")).andExpect(status().isForbidden());
        mockMvc.perform(post("/api/v1/admin/orders/manual").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content("{}")).andExpect(status().isForbidden());
        mockMvc.perform(put("/api/v1/admin/orders/1/returns/1/cancel").with(csrf())).andExpect(status().isForbidden());
        shipments(List.of(new Line(1L, 0, ShippingCarrier.SELF, null, null)), null, false)
                .andExpect(status().isForbidden());
    }

    private ResultActions openReturn(long order, OrderReturnRequests.Open request) throws Exception {
        return mockMvc.perform(post("/api/v1/admin/orders/{id}/returns", order).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsString(request)));
    }

    private ResultActions failedDelivery(long order, String action, Inspection body) throws Exception {
        var request = put("/api/v1/admin/orders/{id}/failed-delivery/" + action, order).with(csrf());
        if (body != null) request.contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsString(body));
        return mockMvc.perform(request);
    }

    private ResultActions putReturn(long order, long ticket, String action, Object value) throws Exception {
        var request = put("/api/v1/admin/orders/{id}/returns/{ticket}/" + action, order, ticket).with(csrf());
        if (value != null) request.contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsString(value));
        return mockMvc.perform(request);
    }

    private long returnId(ResultActions actions) throws Exception {
        return objectMapper.readTree(body(actions)).get("tickets").get(0).get("id").asLong();
    }

    private ResultActions shipments(List<Line> lines, UUID batch, boolean allowUnpaid) throws Exception {
        return mockMvc.perform(put("/api/v1/admin/orders/shipments").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(new SaveShipmentsRequest(lines, batch, allowUnpaid))));
    }

    private long placeOrder(String token, PaymentMethod method) throws Exception {
        addToCart(token, 1);
        return orderId(checkout(token, new CheckoutRequest("Khách Quê", null, "0912345678", "Thôn 1", "Xã Thử", null,
                "Thanh Hóa", null, method, null, null, null)));
    }

    private ResultActions getOrder(long id) throws Exception {
        return mockMvc.perform(get("/api/v1/admin/orders/{id}", id)).andExpect(status().isOk());
    }

    private ResultActions reconciliation(String number, String method, String match) throws Exception {
        entityManager.flush();
        var request = get("/api/v1/admin/orders/reconciliation").param("q", number).param("method", method);
        if (!match.isEmpty()) request.param("status", match);
        return mockMvc.perform(request).andExpect(status().isOk());
    }

    private ResultActions recordPayment(long id, long revision, long amount, String reference) throws Exception {
        return mockMvc.perform(put("/api/v1/admin/orders/reconciliation/{id}", id).with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(new RecordPayment(revision, BigDecimal.valueOf(amount), reference))));
    }

    private long namedOrder(String name, String phone) throws Exception {
        addToCart("session-" + phone, 1);
        return orderId(checkout("session-" + phone, new CheckoutRequest(name, null, phone, "Thôn 1", "Xã Thử", null,
                "Thanh Hóa", null, PaymentMethod.COD, null, null, null)));
    }

    private ResultActions board(String query, String tab) throws Exception {
        entityManager.flush(); // The board reads with plain SQL, inside the same test transaction.
        return mockMvc.perform(get("/api/v1/admin/orders/board").param("q", query).param("tab", tab));
    }

    private ResultActions weigh(long id) throws Exception {
        return mockMvc.perform(get("/api/v1/admin/orders/{id}/weight", id));
    }

    private ResultActions confirm(long id, String fee) throws Exception {
        return mockMvc.perform(put("/api/v1/admin/orders/{id}/confirm", id).with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"shippingFee\":" + fee + "}"));
    }

    private static CheckoutRequest request(String phone, String checkoutKey, BigDecimal expectedSubtotal) {
        return request(phone, checkoutKey, expectedSubtotal, null);
    }

    private static CheckoutRequest request(
            String phone, String checkoutKey, BigDecimal expectedSubtotal, CheckoutRequest.BuyNow buyNow) {
        return new CheckoutRequest("Khách Quê", null, phone, "Thôn 1", "Xã Thử", null, "Thanh Hóa",
                null, PaymentMethod.COD, checkoutKey, expectedSubtotal, buyNow);
    }

    private void addToCart(String token, int quantity) throws Exception {
        mockMvc.perform(post("/api/v1/cart/items").with(csrf()).header("X-Cart-Token", token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new AddToCartRequest(variant.getId(), quantity))))
                .andExpect(status().isOk());
    }

    private ResultActions checkout(String token, CheckoutRequest request) throws Exception {
        return mockMvc.perform(post("/api/v1/checkout")
                .session(checkoutSessions.computeIfAbsent(token, ignored -> new org.springframework.mock.web.MockHttpSession()))
                .with(csrf()).header("X-Cart-Token", token == null ? "" : token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)));
    }

    private ResultActions lookup(String orderNumber, String phone) throws Exception {
        return mockMvc.perform(post("/api/v1/orders/lookup").with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(new OrderLookupRequest(orderNumber, phone))));
    }

    private ResultActions changeStatus(long id, OrderStatus target) throws Exception {
        return changeStatus(id, target, null);
    }

    private ResultActions changeStatus(long id, OrderStatus target, PaymentStatus payment) throws Exception {
        return mockMvc.perform(put("/api/v1/admin/orders/{id}/status", id).with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(new UpdateOrderStatusRequest(target, payment))));
    }

    private ResultActions quoteFee(long id, String fee) throws Exception {
        return mockMvc.perform(put("/api/v1/admin/orders/{id}/shipping-fee", id).with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"shippingFee\":" + fee + "}"));
    }

    private static String body(ResultActions actions) throws Exception {
        return actions.andReturn().getResponse().getContentAsString();
    }

    private long orderId(ResultActions actions) throws Exception {
        return objectMapper.readTree(body(actions.andExpect(status().isCreated()))).get("id").asLong();
    }

    private int stock() {
        return inventoryRepository.findByVariantId(variant.getId()).orElseThrow().getQuantityOnHand();
    }
}
