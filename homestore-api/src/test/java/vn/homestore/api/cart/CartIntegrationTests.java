package vn.homestore.api.cart;

import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;
import vn.homestore.api.cart.api.AddToCartRequest;
import vn.homestore.api.cart.api.UpdateCartItemRequest;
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

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@Transactional
class CartIntegrationTests {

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

    private Product product;
    private ProductVariant variant;

    @BeforeEach
    void setUp() {
        this.mockMvc = MockMvcBuilders
                .webAppContextSetup(context)
                .addFilters(correlationFilter)
                .apply(springSecurity())
                .build();

        Category category = categoryRepository.saveAndFlush(new Category("Cat Cart", "cat-cart"));
        product = productRepository.saveAndFlush(new Product(
                category.getId(), null, "Cart Test Product", "cart-test-product",
                "Short", "Full", ProductStatus.ACTIVE, "SEO", "SEO"
        ));

        variant = productVariantRepository.saveAndFlush(new ProductVariant(
                product.getId(), "SKU-CART-01", null, "Standard Variant",
                BigDecimal.valueOf(250000), BigDecimal.valueOf(300000), null, "VND", VariantStatus.ACTIVE, 0
        ));

        inventoryRepository.saveAndFlush(new InventoryItem(variant.getId(), variant.getSku(), 20, 2, false));
    }

    @Test
    void shouldGetEmptyCartInitially() throws Exception {
        mockMvc.perform(get("/api/v1/cart"))
                .andExpect(status().isOk())
                .andExpect(header().exists("X-Cart-Token"))
                .andExpect(jsonPath("$.itemCount").value(0))
                .andExpect(jsonPath("$.subtotal").value(0))
                .andExpect(jsonPath("$.items", hasSize(0)));
    }

    @Test
    void shouldAddItemToCartAndAccumulateQuantity() throws Exception {
        String sessionToken = "test-cart-session-123";

        AddToCartRequest request = new AddToCartRequest(variant.getId(), 2);

        // Add 2 items
        mockMvc.perform(post("/api/v1/cart/items")
                        .with(csrf())
                        .header("X-Cart-Token", sessionToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.itemCount").value(2))
                .andExpect(jsonPath("$.subtotal").value(500000))
                .andExpect(jsonPath("$.items", hasSize(1)))
                .andExpect(jsonPath("$.items[0].productName").value("Cart Test Product"))
                .andExpect(jsonPath("$.items[0].sku").value("SKU-CART-01"))
                .andExpect(jsonPath("$.items[0].unitPrice").value(250000))
                .andExpect(jsonPath("$.items[0].quantity").value(2))
                .andExpect(jsonPath("$.items[0].lineTotal").value(500000));

        // Add 3 more of same item -> accumulates to 5
        AddToCartRequest request2 = new AddToCartRequest(variant.getId(), 3);

        mockMvc.perform(post("/api/v1/cart/items")
                        .with(csrf())
                        .header("X-Cart-Token", sessionToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request2)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.itemCount").value(5))
                .andExpect(jsonPath("$.subtotal").value(1250000))
                .andExpect(jsonPath("$.items", hasSize(1)))
                .andExpect(jsonPath("$.items[0].quantity").value(5));
    }

    @Test
    void shouldUpdateItemQuantityAndRemoveWhenZero() throws Exception {
        String sessionToken = "test-cart-update-session";

        AddToCartRequest addReq = new AddToCartRequest(variant.getId(), 2);
        MvcResult addResult = mockMvc.perform(post("/api/v1/cart/items")
                        .with(csrf())
                        .header("X-Cart-Token", sessionToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(addReq)))
                .andExpect(status().isOk())
                .andReturn();

        Long itemId = objectMapper.readTree(addResult.getResponse().getContentAsString())
                .get("items").get(0).get("id").asLong();

        // Update quantity to 4
        UpdateCartItemRequest updateReq = new UpdateCartItemRequest(4);
        mockMvc.perform(put("/api/v1/cart/items/{itemId}", itemId)
                        .with(csrf())
                        .header("X-Cart-Token", sessionToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updateReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.itemCount").value(4))
                .andExpect(jsonPath("$.subtotal").value(1000000));

        // Update quantity to 0 -> removes item
        UpdateCartItemRequest zeroReq = new UpdateCartItemRequest(0);
        mockMvc.perform(put("/api/v1/cart/items/{itemId}", itemId)
                        .with(csrf())
                        .header("X-Cart-Token", sessionToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(zeroReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.itemCount").value(0))
                .andExpect(jsonPath("$.items", hasSize(0)));
    }

    @Test
    void shouldClearCartSuccessfully() throws Exception {
        String sessionToken = "test-clear-cart";

        AddToCartRequest addReq = new AddToCartRequest(variant.getId(), 3);
        mockMvc.perform(post("/api/v1/cart/items")
                        .with(csrf())
                        .header("X-Cart-Token", sessionToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(addReq)))
                .andExpect(status().isOk());

        mockMvc.perform(delete("/api/v1/cart")
                        .with(csrf())
                        .header("X-Cart-Token", sessionToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.itemCount").value(0))
                .andExpect(jsonPath("$.items", hasSize(0)));
    }

    @Test
    void shouldRejectWhenQuantityExceedsAvailableStock() throws Exception {
        String sessionToken = "test-stock-limit";

        AddToCartRequest addReq = new AddToCartRequest(variant.getId(), 50); // Stock is 20
        mockMvc.perform(post("/api/v1/cart/items")
                        .with(csrf())
                        .header("X-Cart-Token", sessionToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(addReq)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void shouldRejectInactiveVariant() throws Exception {
        ProductVariant inactiveVariant = productVariantRepository.saveAndFlush(new ProductVariant(
                product.getId(), "SKU-INACTIVE", null, "Inactive", BigDecimal.valueOf(100000), null, null, "VND", VariantStatus.INACTIVE, 1
        ));

        AddToCartRequest addReq = new AddToCartRequest(inactiveVariant.getId(), 1);
        mockMvc.perform(post("/api/v1/cart/items")
                        .with(csrf())
                        .header("X-Cart-Token", "session-inactive")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(addReq)))
                .andExpect(status().isBadRequest());
    }
}
