package vn.homestore.api.catalog.variant;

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
import vn.homestore.api.catalog.attribute.domain.Attribute;
import vn.homestore.api.catalog.attribute.domain.AttributeValue;
import vn.homestore.api.catalog.attribute.infrastructure.AttributeRepository;
import vn.homestore.api.catalog.attribute.infrastructure.AttributeValueRepository;
import vn.homestore.api.catalog.category.domain.Category;
import vn.homestore.api.catalog.category.infrastructure.CategoryRepository;
import vn.homestore.api.catalog.product.domain.Product;
import vn.homestore.api.catalog.product.domain.ProductStatus;
import vn.homestore.api.catalog.product.infrastructure.ProductRepository;
import vn.homestore.api.catalog.productattribute.domain.ProductAttribute;
import vn.homestore.api.catalog.productattribute.domain.ProductAttributeValue;
import vn.homestore.api.catalog.productattribute.infrastructure.ProductAttributeRepository;
import vn.homestore.api.catalog.productattribute.infrastructure.ProductAttributeValueRepository;
import vn.homestore.api.catalog.variant.api.CreateVariantRequest;
import vn.homestore.api.catalog.variant.api.UpdateVariantRequest;
import vn.homestore.api.catalog.variant.api.VariantAttributeAssignmentRequest;
import vn.homestore.api.catalog.variant.domain.ProductVariant;
import vn.homestore.api.catalog.variant.domain.VariantStatus;
import vn.homestore.api.catalog.variant.infrastructure.ProductVariantRepository;
import vn.homestore.api.common.web.RequestCorrelationFilter;

import java.math.BigDecimal;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasSize;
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
class ProductVariantIntegrationTests {

    private MockMvc mockMvc;

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private RequestCorrelationFilter correlationFilter;

    private final ObjectMapper objectMapper = JsonMapper.builder().build();

    @Autowired private ProductRepository productRepository;
    @Autowired private CategoryRepository categoryRepository;
    @Autowired private AttributeRepository attributeRepository;
    @Autowired private AttributeValueRepository attributeValueRepository;
    @Autowired private ProductAttributeRepository productAttributeRepository;
    @Autowired private ProductAttributeValueRepository productAttributeValueRepository;
    @Autowired private ProductVariantRepository productVariantRepository;

    private Product product;
    private ProductAttribute productAttributeColor;
    private AttributeValue colorBlack;
    private AttributeValue colorWhite;

    @BeforeEach
    void setUp() {
        this.mockMvc = MockMvcBuilders
                .webAppContextSetup(context)
                .addFilters(correlationFilter)
                .apply(springSecurity())
                .build();

        Category category = categoryRepository.saveAndFlush(new Category("Category 1", "cat-1"));
        product = productRepository.saveAndFlush(new Product(
                category.getId(),
                null,
                "Base Product",
                "base-product",
                "Short",
                "Full",
                ProductStatus.ACTIVE,
                "SEO",
                "SEO"
        ));

        Attribute colorAttr = attributeRepository.saveAndFlush(new Attribute("Color", "color", "Color attribute", 0, true));
        colorBlack = attributeValueRepository.saveAndFlush(new AttributeValue(colorAttr.getId(), "Black", "black", 0, true));
        colorWhite = attributeValueRepository.saveAndFlush(new AttributeValue(colorAttr.getId(), "White", "white", 1, true));

        productAttributeColor = productAttributeRepository.saveAndFlush(new ProductAttribute(product.getId(), colorAttr.getId(), 0));
        productAttributeValueRepository.saveAndFlush(new ProductAttributeValue(productAttributeColor.getId(), colorBlack.getId(), 0));
        productAttributeValueRepository.saveAndFlush(new ProductAttributeValue(productAttributeColor.getId(), colorWhite.getId(), 1));
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void shouldCreateVariantSuccessfullyForAdmin() throws Exception {
        CreateVariantRequest request = new CreateVariantRequest(
                "SKU-COLOR-BLACK",
                "BARCODE-12345",
                "Base Product - Black",
                BigDecimal.valueOf(1290000),
                BigDecimal.valueOf(1590000),
                BigDecimal.valueOf(800000),
                "VND",
                VariantStatus.ACTIVE,
                0,
                List.of(new VariantAttributeAssignmentRequest(productAttributeColor.getId(), colorBlack.getId()))
        );

        mockMvc.perform(post("/api/v1/admin/products/{productId}/variants", product.getId())
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.sku").value("SKU-COLOR-BLACK"))
                .andExpect(jsonPath("$.barcode").value("BARCODE-12345"))
                .andExpect(jsonPath("$.title").value("Base Product - Black"))
                .andExpect(jsonPath("$.price").value(1290000))
                .andExpect(jsonPath("$.compareAtPrice").value(1590000))
                .andExpect(jsonPath("$.costPrice").value(800000))
                .andExpect(jsonPath("$.currency").value("VND"))
                .andExpect(jsonPath("$.status").value("ACTIVE"))
                .andExpect(jsonPath("$.productId").value(product.getId()))
                .andExpect(jsonPath("$.attributes", hasSize(1)))
                .andExpect(jsonPath("$.attributes[0].productAttributeId").value(productAttributeColor.getId()))
                .andExpect(jsonPath("$.attributes[0].attributeValueId").value(colorBlack.getId()));
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void shouldRejectNegativePrice() throws Exception {
        CreateVariantRequest request = new CreateVariantRequest(
                "SKU-NEG-PRICE",
                null,
                "Negative Price",
                BigDecimal.valueOf(-100),
                null,
                null,
                "VND",
                VariantStatus.ACTIVE,
                0,
                List.of()
        );

        mockMvc.perform(post("/api/v1/admin/products/{productId}/variants", product.getId())
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest());
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void shouldRejectCompareAtPriceLowerThanPrice() throws Exception {
        CreateVariantRequest request = new CreateVariantRequest(
                "SKU-INVALID-COMPARE",
                null,
                "Invalid Compare",
                BigDecimal.valueOf(1000),
                BigDecimal.valueOf(500),
                null,
                "VND",
                VariantStatus.ACTIVE,
                0,
                List.of()
        );

        mockMvc.perform(post("/api/v1/admin/products/{productId}/variants", product.getId())
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest());
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void shouldRejectNegativeCostPrice() throws Exception {
        CreateVariantRequest request = new CreateVariantRequest(
                "SKU-NEG-COST",
                null,
                "Negative Cost",
                BigDecimal.valueOf(1000),
                null,
                BigDecimal.valueOf(-50),
                "VND",
                VariantStatus.ACTIVE,
                0,
                List.of()
        );

        mockMvc.perform(post("/api/v1/admin/products/{productId}/variants", product.getId())
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest());
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void shouldRejectDuplicateSku() throws Exception {
        CreateVariantRequest request1 = new CreateVariantRequest(
                "SKU-DUP",
                null,
                "Variant 1",
                BigDecimal.valueOf(100000),
                null,
                null,
                "VND",
                VariantStatus.ACTIVE,
                0,
                List.of()
        );

        mockMvc.perform(post("/api/v1/admin/products/{productId}/variants", product.getId())
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request1)))
                .andExpect(status().isCreated());

        CreateVariantRequest request2 = new CreateVariantRequest(
                "SKU-DUP",
                null,
                "Variant 2",
                BigDecimal.valueOf(200000),
                null,
                null,
                "VND",
                VariantStatus.ACTIVE,
                1,
                List.of()
        );

        mockMvc.perform(post("/api/v1/admin/products/{productId}/variants", product.getId())
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request2)))
                .andExpect(status().isConflict());
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void shouldRejectAttributeValueNotAssignedToProduct() throws Exception {
        Attribute sizeAttr = attributeRepository.saveAndFlush(new Attribute("Size", "size", "Size attribute", 1, true));
        AttributeValue sizeLarge = attributeValueRepository.saveAndFlush(new AttributeValue(sizeAttr.getId(), "Large", "large", 0, true));

        CreateVariantRequest request = new CreateVariantRequest(
                "SKU-INVALID-ATTR",
                null,
                "Invalid Variant",
                BigDecimal.valueOf(100000),
                null,
                null,
                "VND",
                VariantStatus.ACTIVE,
                0,
                List.of(new VariantAttributeAssignmentRequest(99999L, sizeLarge.getId()))
        );

        mockMvc.perform(post("/api/v1/admin/products/{productId}/variants", product.getId())
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest());
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void shouldListVariantsForProduct() throws Exception {
        productVariantRepository.saveAndFlush(new ProductVariant(
                product.getId(), "SKU-LIST-1", null, "Variant 1", BigDecimal.valueOf(100000), null, null, "VND", VariantStatus.ACTIVE, 0
        ));
        productVariantRepository.saveAndFlush(new ProductVariant(
                product.getId(), "SKU-LIST-2", null, "Variant 2", BigDecimal.valueOf(200000), null, null, "VND", VariantStatus.ACTIVE, 1
        ));

        mockMvc.perform(get("/api/v1/admin/products/{productId}/variants", product.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].sku").value("SKU-LIST-1"))
                .andExpect(jsonPath("$[0].price").value(100000))
                .andExpect(jsonPath("$[1].sku").value("SKU-LIST-2"))
                .andExpect(jsonPath("$[1].price").value(200000));
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void shouldUpdateVariantSuccessfully() throws Exception {
        ProductVariant variant = productVariantRepository.saveAndFlush(new ProductVariant(
                product.getId(), "SKU-UPDATE-OLD", null, "Old Title", BigDecimal.valueOf(100000), null, null, "VND", VariantStatus.DRAFT, 0
        ));

        UpdateVariantRequest request = new UpdateVariantRequest(
                "SKU-UPDATE-NEW",
                "NEW-BARCODE",
                "New Title",
                BigDecimal.valueOf(180000),
                BigDecimal.valueOf(220000),
                BigDecimal.valueOf(120000),
                "VND",
                VariantStatus.ACTIVE,
                5,
                List.of(new VariantAttributeAssignmentRequest(productAttributeColor.getId(), colorWhite.getId()))
        );

        mockMvc.perform(put("/api/v1/admin/products/{productId}/variants/{variantId}", product.getId(), variant.getId())
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.sku").value("SKU-UPDATE-NEW"))
                .andExpect(jsonPath("$.title").value("New Title"))
                .andExpect(jsonPath("$.price").value(180000))
                .andExpect(jsonPath("$.compareAtPrice").value(220000))
                .andExpect(jsonPath("$.costPrice").value(120000))
                .andExpect(jsonPath("$.barcode").value("NEW-BARCODE"))
                .andExpect(jsonPath("$.status").value("ACTIVE"))
                .andExpect(jsonPath("$.sortOrder").value(5))
                .andExpect(jsonPath("$.attributes", hasSize(1)))
                .andExpect(jsonPath("$.attributes[0].attributeValueId").value(colorWhite.getId()));
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void shouldArchiveVariant() throws Exception {
        ProductVariant variant = productVariantRepository.saveAndFlush(new ProductVariant(
                product.getId(), "SKU-ARCHIVE", null, "To Archive", BigDecimal.valueOf(100000), null, null, "VND", VariantStatus.ACTIVE, 0
        ));

        mockMvc.perform(delete("/api/v1/admin/products/{productId}/variants/{variantId}", product.getId(), variant.getId())
                        .with(csrf()))
                .andExpect(status().isNoContent());

        ProductVariant updated = productVariantRepository.findById(variant.getId()).orElseThrow();
        assertThat(updated.getStatus()).isEqualTo(VariantStatus.ARCHIVED);
        assertThat(updated.getArchivedAt()).isNotNull();
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void shouldRejectModifyingVariantsOnArchivedProduct() throws Exception {
        product.archive();
        productRepository.saveAndFlush(product);

        CreateVariantRequest request = new CreateVariantRequest(
                "SKU-ARCHIVED-PROD",
                null,
                "Title",
                BigDecimal.valueOf(100000),
                null,
                null,
                "VND",
                VariantStatus.ACTIVE,
                0,
                List.of()
        );

        mockMvc.perform(post("/api/v1/admin/products/{productId}/variants", product.getId())
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void shouldRejectAnonymousUsersFromAdminVariantEndpoints() throws Exception {
        mockMvc.perform(get("/api/v1/admin/products/{productId}/variants", product.getId()))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @WithMockUser(roles = "CUSTOMER")
    void shouldRejectCustomerUsersFromAdminVariantEndpoints() throws Exception {
        mockMvc.perform(get("/api/v1/admin/products/{productId}/variants", product.getId()))
                .andExpect(status().isForbidden());
    }
}
