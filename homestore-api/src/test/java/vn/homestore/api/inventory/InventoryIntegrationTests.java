package vn.homestore.api.inventory;

import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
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
import vn.homestore.api.common.web.RequestCorrelationFilter;
import vn.homestore.api.inventory.api.AdjustStockRequest;
import vn.homestore.api.inventory.api.UpdateInventoryRequest;
import vn.homestore.api.inventory.domain.InventoryItem;
import vn.homestore.api.inventory.infrastructure.InventoryRepository;

import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.greaterThanOrEqualTo;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@Transactional
class InventoryIntegrationTests {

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

    private ProductVariant variant;

    @BeforeEach
    void setUp() {
        this.mockMvc = MockMvcBuilders
                .webAppContextSetup(context)
                .addFilters(correlationFilter)
                .apply(springSecurity())
                .build();

        Category category = categoryRepository.saveAndFlush(new Category("Cat Inv", "cat-inv"));
        Product product = productRepository.saveAndFlush(new Product(
                category.getId(),
                null,
                "Inv Product",
                "inv-product",
                "Short",
                "Full",
                ProductStatus.ACTIVE,
                "SEO",
                "SEO"
        ));

        variant = productVariantRepository.saveAndFlush(new ProductVariant(
                product.getId(),
                "SKU-INV-001",
                "BARCODE-INV",
                "Inv Variant",
                BigDecimal.valueOf(500000),
                null,
                null,
                "VND",
                VariantStatus.ACTIVE,
                0
        ));
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void shouldGetOrCreateInventoryForVariant() throws Exception {
        mockMvc.perform(get("/api/v1/admin/inventory/variants/{variantId}", variant.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.variantId").value(variant.getId()))
                .andExpect(jsonPath("$.sku").value("SKU-INV-001"))
                .andExpect(jsonPath("$.quantityOnHand").value(0))
                .andExpect(jsonPath("$.reservedQuantity").value(0))
                .andExpect(jsonPath("$.availableQuantity").value(0))
                .andExpect(jsonPath("$.status").value("OUT_OF_STOCK"));
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void shouldUpdateInventorySuccessfully() throws Exception {
        UpdateInventoryRequest request = new UpdateInventoryRequest(
                50,
                5,
                false
        );

        mockMvc.perform(put("/api/v1/admin/inventory/variants/{variantId}", variant.getId())
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.quantityOnHand").value(50))
                .andExpect(jsonPath("$.reservedQuantity").value(0))
                .andExpect(jsonPath("$.availableQuantity").value(50))
                .andExpect(jsonPath("$.status").value("IN_STOCK"));
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void shouldAdjustStockDelta() throws Exception {
        inventoryRepository.saveAndFlush(new InventoryItem(variant.getId(), variant.getSku(), 20, 5, false));

        AdjustStockRequest request = new AdjustStockRequest(15);

        mockMvc.perform(post("/api/v1/admin/inventory/variants/{variantId}/adjust", variant.getId())
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.quantityOnHand").value(35))
                .andExpect(jsonPath("$.availableQuantity").value(35));
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void shouldReflectLowStockStatus() throws Exception {
        UpdateInventoryRequest request = new UpdateInventoryRequest(
                3,
                5,
                false
        );

        mockMvc.perform(put("/api/v1/admin/inventory/variants/{variantId}", variant.getId())
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.quantityOnHand").value(3))
                .andExpect(jsonPath("$.status").value("LOW_STOCK"));

        mockMvc.perform(get("/api/v1/admin/inventory/low-stock"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(greaterThanOrEqualTo(1))));
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void shouldRejectNegativeQuantityOnHand() throws Exception {
        UpdateInventoryRequest request = new UpdateInventoryRequest(
                -10,
                5,
                false
        );

        mockMvc.perform(put("/api/v1/admin/inventory/variants/{variantId}", variant.getId())
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void shouldRejectAnonymousUsersFromAdminInventory() throws Exception {
        mockMvc.perform(get("/api/v1/admin/inventory/variants/{variantId}", variant.getId()))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @WithMockUser(roles = "CUSTOMER")
    void shouldRejectCustomerUsersFromAdminInventory() throws Exception {
        mockMvc.perform(get("/api/v1/admin/inventory/variants/{variantId}", variant.getId()))
                .andExpect(status().isForbidden());
    }
}
