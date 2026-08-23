package vn.homestore.api.catalog.media;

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
import vn.homestore.api.catalog.media.api.CreateProductMediaRequest;
import vn.homestore.api.catalog.media.api.UpdateProductMediaRequest;
import vn.homestore.api.catalog.media.domain.ProductMedia;
import vn.homestore.api.catalog.media.infrastructure.ProductMediaRepository;
import vn.homestore.api.catalog.product.domain.Product;
import vn.homestore.api.catalog.product.domain.ProductStatus;
import vn.homestore.api.catalog.product.infrastructure.ProductRepository;
import vn.homestore.api.catalog.variant.domain.ProductVariant;
import vn.homestore.api.catalog.variant.domain.VariantStatus;
import vn.homestore.api.catalog.variant.infrastructure.ProductVariantRepository;
import vn.homestore.api.common.web.RequestCorrelationFilter;

import java.math.BigDecimal;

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
class ProductMediaIntegrationTests {

    private MockMvc mockMvc;

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private RequestCorrelationFilter correlationFilter;

    private final ObjectMapper objectMapper = JsonMapper.builder().build();

    @Autowired private CategoryRepository categoryRepository;
    @Autowired private ProductRepository productRepository;
    @Autowired private ProductVariantRepository productVariantRepository;
    @Autowired private ProductMediaRepository productMediaRepository;

    private Product product;
    private ProductVariant variant;

    @BeforeEach
    void setUp() {
        this.mockMvc = MockMvcBuilders
                .webAppContextSetup(context)
                .addFilters(correlationFilter)
                .apply(springSecurity())
                .build();

        Category category = categoryRepository.saveAndFlush(new Category("Cat Media", "cat-media"));
        product = productRepository.saveAndFlush(new Product(
                category.getId(),
                null,
                "Media Product",
                "media-product",
                "Short",
                "Full",
                ProductStatus.ACTIVE,
                "SEO",
                "SEO"
        ));

        variant = productVariantRepository.saveAndFlush(new ProductVariant(
                product.getId(),
                "SKU-MEDIA-001",
                null,
                "Media Variant",
                BigDecimal.valueOf(100000),
                null,
                null,
                "VND",
                VariantStatus.ACTIVE,
                0
        ));
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void shouldAddMediaSuccessfullyForAdmin() throws Exception {
        CreateProductMediaRequest request = new CreateProductMediaRequest(
                null,
                "https://example.com/image1.jpg",
                "Image 1 Alt",
                vn.homestore.api.catalog.media.domain.MediaType.IMAGE,
                true,
                0
        );

        mockMvc.perform(post("/api/v1/admin/products/{productId}/media", product.getId())
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.productId").value(product.getId()))
                .andExpect(jsonPath("$.url").value("https://example.com/image1.jpg"))
                .andExpect(jsonPath("$.altText").value("Image 1 Alt"))
                .andExpect(jsonPath("$.mediaType").value("IMAGE"))
                .andExpect(jsonPath("$.isPrimary").value(true))
                .andExpect(jsonPath("$.sortOrder").value(0));
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void shouldAutoUnsetPreviousPrimaryWhenNewPrimaryAdded() throws Exception {
        productMediaRepository.saveAndFlush(new ProductMedia(
                product.getId(), null, "https://example.com/old-primary.jpg", "Old", vn.homestore.api.catalog.media.domain.MediaType.IMAGE, true, 0
        ));

        CreateProductMediaRequest request = new CreateProductMediaRequest(
                null,
                "https://example.com/new-primary.jpg",
                "New",
                vn.homestore.api.catalog.media.domain.MediaType.IMAGE,
                true,
                1
        );

        mockMvc.perform(post("/api/v1/admin/products/{productId}/media", product.getId())
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.isPrimary").value(true));

        mockMvc.perform(get("/api/v1/admin/products/{productId}/media", product.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].url").value("https://example.com/new-primary.jpg"))
                .andExpect(jsonPath("$[0].isPrimary").value(true))
                .andExpect(jsonPath("$[1].url").value("https://example.com/old-primary.jpg"))
                .andExpect(jsonPath("$[1].isPrimary").value(false));
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void shouldAddMediaWithVariant() throws Exception {
        CreateProductMediaRequest request = new CreateProductMediaRequest(
                variant.getId(),
                "https://example.com/variant-image.jpg",
                "Variant Image",
                vn.homestore.api.catalog.media.domain.MediaType.IMAGE,
                false,
                0
        );

        mockMvc.perform(post("/api/v1/admin/products/{productId}/media", product.getId())
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.variantId").value(variant.getId()))
                .andExpect(jsonPath("$.isPrimary").value(false));
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void shouldRejectVariantNotBelongingToProduct() throws Exception {
        CreateProductMediaRequest request = new CreateProductMediaRequest(
                99999L,
                "https://example.com/invalid-variant.jpg",
                "Invalid",
                vn.homestore.api.catalog.media.domain.MediaType.IMAGE,
                false,
                0
        );

        mockMvc.perform(post("/api/v1/admin/products/{productId}/media", product.getId())
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest());
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void shouldSetPrimaryMedia() throws Exception {
        ProductMedia media1 = productMediaRepository.saveAndFlush(new ProductMedia(
                product.getId(), null, "https://example.com/1.jpg", null, vn.homestore.api.catalog.media.domain.MediaType.IMAGE, true, 0
        ));
        ProductMedia media2 = productMediaRepository.saveAndFlush(new ProductMedia(
                product.getId(), null, "https://example.com/2.jpg", null, vn.homestore.api.catalog.media.domain.MediaType.IMAGE, false, 1
        ));

        mockMvc.perform(put("/api/v1/admin/products/{productId}/media/{mediaId}/primary", product.getId(), media2.getId())
                        .with(csrf()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(media2.getId()))
                .andExpect(jsonPath("$.isPrimary").value(true));

        ProductMedia updated1 = productMediaRepository.findById(media1.getId()).orElseThrow();
        assertThat(updated1.isPrimary()).isFalse();
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void shouldDeleteMedia() throws Exception {
        ProductMedia media = productMediaRepository.saveAndFlush(new ProductMedia(
                product.getId(), null, "https://example.com/delete.jpg", null, vn.homestore.api.catalog.media.domain.MediaType.IMAGE, false, 0
        ));

        mockMvc.perform(delete("/api/v1/admin/products/{productId}/media/{mediaId}", product.getId(), media.getId())
                        .with(csrf()))
                .andExpect(status().isNoContent());

        assertThat(productMediaRepository.existsById(media.getId())).isFalse();
    }

    @Test
    void shouldRejectAnonymousUsersFromAdminMedia() throws Exception {
        mockMvc.perform(get("/api/v1/admin/products/{productId}/media", product.getId()))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @WithMockUser(roles = "CUSTOMER")
    void shouldRejectCustomerUsersFromAdminMedia() throws Exception {
        mockMvc.perform(get("/api/v1/admin/products/{productId}/media", product.getId()))
                .andExpect(status().isForbidden());
    }
}
