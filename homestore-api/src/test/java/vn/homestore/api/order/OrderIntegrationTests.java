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
import vn.homestore.api.order.api.OrderLookupRequest;
import vn.homestore.api.order.api.UpdateOrderStatusRequest;
import vn.homestore.api.order.domain.OrderStatus;
import vn.homestore.api.order.domain.PaymentMethod;
import vn.homestore.api.order.domain.PaymentStatus;
import vn.homestore.api.shop.api.SaveShopSettingsRequest;
import vn.homestore.api.shop.application.ShopSettingsService;

import java.math.BigDecimal;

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
    @Autowired private jakarta.persistence.EntityManager entityManager;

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
                .andExpect(jsonPath("$.customerName").value("Nguyễn Văn A"));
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
        shopSettingsService.save(new SaveShopSettingsRequest(
                null, null, null, null, null, null, null, "Ngân hàng Thử", "0011 2233", "NGUYEN VAN THU", null, null));
        long transfer = placeOrder("session-transfer", PaymentMethod.BANK_TRANSFER);
        long cash = placeOrder("session-cash", PaymentMethod.COD);

        getOrder(transfer).andExpect(jsonPath("$.transferTo").isEmpty());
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
        changeStatus(refund, OrderStatus.CANCELLED, PaymentStatus.PAID).andExpect(status().isOk());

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
    @WithMockUser(roles = "CUSTOMER")
    void shouldKeepOrderBoardFromCustomers() throws Exception {
        board("", "todo").andExpect(status().isForbidden());
        weigh(1).andExpect(status().isForbidden());
        confirm(1, "0").andExpect(status().isForbidden());
    }

    private long placeOrder(String token, PaymentMethod method) throws Exception {
        addToCart(token, 1);
        return orderId(checkout(token, new CheckoutRequest("Khách Quê", null, "0912345678", "Thôn 1", "Xã Thử", null,
                "Thanh Hóa", null, method, null, null, null)));
    }

    private ResultActions getOrder(long id) throws Exception {
        return mockMvc.perform(get("/api/v1/admin/orders/{id}", id)).andExpect(status().isOk());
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
        return mockMvc.perform(post("/api/v1/checkout").with(csrf()).header("X-Cart-Token", token == null ? "" : token)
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
