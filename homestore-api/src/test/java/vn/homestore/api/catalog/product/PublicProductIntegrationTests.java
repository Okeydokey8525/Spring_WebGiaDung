package vn.homestore.api.catalog.product;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;
import vn.homestore.api.catalog.attribute.domain.Attribute;
import vn.homestore.api.catalog.attribute.domain.AttributeValue;
import vn.homestore.api.catalog.attribute.infrastructure.AttributeRepository;
import vn.homestore.api.catalog.attribute.infrastructure.AttributeValueRepository;
import vn.homestore.api.catalog.brand.domain.Brand;
import vn.homestore.api.catalog.brand.infrastructure.BrandRepository;
import vn.homestore.api.catalog.category.domain.Category;
import vn.homestore.api.catalog.category.infrastructure.CategoryRepository;
import vn.homestore.api.catalog.media.domain.MediaType;
import vn.homestore.api.catalog.media.domain.ProductMedia;
import vn.homestore.api.catalog.media.infrastructure.ProductMediaRepository;
import vn.homestore.api.catalog.product.domain.Product;
import vn.homestore.api.catalog.product.domain.ProductStatus;
import vn.homestore.api.catalog.product.infrastructure.ProductRepository;
import vn.homestore.api.catalog.productattribute.domain.ProductAttribute;
import vn.homestore.api.catalog.productattribute.domain.ProductAttributeValue;
import vn.homestore.api.catalog.productattribute.infrastructure.ProductAttributeRepository;
import vn.homestore.api.catalog.productattribute.infrastructure.ProductAttributeValueRepository;
import vn.homestore.api.catalog.variant.domain.ProductVariant;
import vn.homestore.api.catalog.variant.domain.VariantAttributeValue;
import vn.homestore.api.catalog.variant.domain.VariantStatus;
import vn.homestore.api.catalog.variant.infrastructure.ProductVariantRepository;
import vn.homestore.api.catalog.variant.infrastructure.VariantAttributeValueRepository;
import vn.homestore.api.common.web.RequestCorrelationFilter;
import vn.homestore.api.inventory.domain.InventoryItem;
import vn.homestore.api.inventory.infrastructure.InventoryRepository;

import java.math.BigDecimal;

import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@Transactional
class PublicProductIntegrationTests {

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private RequestCorrelationFilter correlationFilter;

    @Autowired private ProductRepository productRepository;
    @Autowired private CategoryRepository categoryRepository;
    @Autowired private BrandRepository brandRepository;
    @Autowired private AttributeRepository attributeRepository;
    @Autowired private AttributeValueRepository attributeValueRepository;
    @Autowired private ProductAttributeRepository productAttributeRepository;
    @Autowired private ProductAttributeValueRepository productAttributeValueRepository;
    @Autowired private ProductVariantRepository productVariantRepository;
    @Autowired private VariantAttributeValueRepository variantAttributeValueRepository;
    @Autowired private ProductMediaRepository productMediaRepository;
    @Autowired private InventoryRepository inventoryRepository;
    @Autowired private JdbcTemplate jdbcTemplate;

    private MockMvc mockMvc;
    private Category category;
    private Brand brand;

    @BeforeEach
    void setUp() {
        this.mockMvc = MockMvcBuilders
                .webAppContextSetup(context)
                .addFilters(correlationFilter)
                .apply(springSecurity())
                .build();

        category = categoryRepository.saveAndFlush(new Category("Thiết bị nhà bếp", "thiet-bi-nha-bep"));
        brand = brandRepository.saveAndFlush(new Brand("Philips", "philips"));
    }

    @Test
    void shouldListActiveProductsWithEnrichedSummaryThumbnailAndPricing() throws Exception {
        Product p1 = productRepository.saveAndFlush(new Product(
                category.getId(), brand.getId(), "Nồi chiên không dầu Philips HD9252", "noi-chien-khong-dau-philips-hd9252",
                "Nồi chiên 4.1L", "Mô tả chi tiết", ProductStatus.ACTIVE, "SEO Title", "SEO Desc"
        ));

        productMediaRepository.saveAndFlush(new ProductMedia(
                p1.getId(), null, "https://example.com/p1-thumb.jpg", "Thumbnail", MediaType.IMAGE, true, 0
        ));

        ProductVariant v1 = productVariantRepository.saveAndFlush(new ProductVariant(
                p1.getId(), "SKU-HD9252-BLK", null, "Đen", BigDecimal.valueOf(1290000), BigDecimal.valueOf(1590000), BigDecimal.valueOf(800000), "VND", VariantStatus.ACTIVE, 0
        ));
        ProductVariant v2 = productVariantRepository.saveAndFlush(new ProductVariant(
                p1.getId(), "SKU-HD9252-WHT", null, "Trắng", BigDecimal.valueOf(1390000), BigDecimal.valueOf(1690000), BigDecimal.valueOf(850000), "VND", VariantStatus.ACTIVE, 1
        ));

        inventoryRepository.saveAndFlush(new InventoryItem(v1.getId(), v1.getSku(), 10, 2, false));
        inventoryRepository.saveAndFlush(new InventoryItem(v2.getId(), v2.getSku(), 5, 2, false));

        mockMvc.perform(get("/api/v1/products"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items", hasSize(1)))
                .andExpect(jsonPath("$.items[0].name").value("Nồi chiên không dầu Philips HD9252"))
                .andExpect(jsonPath("$.items[0].category.name").value("Thiết bị nhà bếp"))
                .andExpect(jsonPath("$.items[0].brand.name").value("Philips"))
                .andExpect(jsonPath("$.items[0].thumbnail.url").value("https://example.com/p1-thumb.jpg"))
                .andExpect(jsonPath("$.items[0].thumbnail.isPrimary").value(true))
                .andExpect(jsonPath("$.items[0].priceRange.minPrice").value(1290000))
                .andExpect(jsonPath("$.items[0].priceRange.maxPrice").value(1390000))
                .andExpect(jsonPath("$.items[0].inStock").value(true))
                .andExpect(jsonPath("$.items[0].hasVariants").value(true))
                .andExpect(jsonPath("$.items[0].costPrice").doesNotExist())
                .andExpect(jsonPath("$.items[0].cost_price").doesNotExist());
    }

    @Test
    void shouldGetProductDetailWithMediaGalleryAndVariants() throws Exception {
        Product p = productRepository.saveAndFlush(new Product(
                category.getId(), brand.getId(), "Nồi chiên HD9252", "noi-chien-hd9252",
                "Short", "Full Description", ProductStatus.ACTIVE, "SEO Title", "SEO Desc"
        ));

        // Media gallery
        productMediaRepository.saveAndFlush(new ProductMedia(p.getId(), null, "https://example.com/main.jpg", "Main", MediaType.IMAGE, true, 0));
        productMediaRepository.saveAndFlush(new ProductMedia(p.getId(), null, "https://example.com/detail.jpg", "Detail", MediaType.IMAGE, false, 1));

        // Attribute & Value
        Attribute colorAttr = attributeRepository.saveAndFlush(new Attribute("Màu sắc", "mau-sac", "Màu", 0, true));
        AttributeValue colorBlack = attributeValueRepository.saveAndFlush(new AttributeValue(colorAttr.getId(), "Đen", "den", 0, true));
        ProductAttribute pa = productAttributeRepository.saveAndFlush(new ProductAttribute(p.getId(), colorAttr.getId(), 0));
        productAttributeValueRepository.saveAndFlush(new ProductAttributeValue(pa.getId(), colorBlack.getId(), 0));

        // Variant
        ProductVariant variant = productVariantRepository.saveAndFlush(new ProductVariant(
                p.getId(), "SKU-DETAIL-001", "BARCODE-001", "Bản Màu Đen", BigDecimal.valueOf(1290000), BigDecimal.valueOf(1590000), BigDecimal.valueOf(800000), "VND", VariantStatus.ACTIVE, 0
        ));
        variantAttributeValueRepository.saveAndFlush(new VariantAttributeValue(variant.getId(), pa.getId(), colorBlack.getId()));
        inventoryRepository.saveAndFlush(new InventoryItem(variant.getId(), variant.getSku(), 15, 2, false));

        mockMvc.perform(get("/api/v1/products/{slug}", "noi-chien-hd9252"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Nồi chiên HD9252"))
                .andExpect(jsonPath("$.category.name").value("Thiết bị nhà bếp"))
                .andExpect(jsonPath("$.brand.name").value("Philips"))
                .andExpect(jsonPath("$.media", hasSize(2)))
                .andExpect(jsonPath("$.media[0].url").value("https://example.com/main.jpg"))
                .andExpect(jsonPath("$.media[0].isPrimary").value(true))
                .andExpect(jsonPath("$.variants", hasSize(1)))
                .andExpect(jsonPath("$.variants[0].sku").value("SKU-DETAIL-001"))
                .andExpect(jsonPath("$.variants[0].price").value(1290000))
                .andExpect(jsonPath("$.variants[0].inStock").value(true))
                .andExpect(jsonPath("$.variants[0].availableQuantity").value(15))
                .andExpect(jsonPath("$.variants[0].attributes", hasSize(1)))
                .andExpect(jsonPath("$.variants[0].attributes[0].attributeName").value("Màu sắc"))
                .andExpect(jsonPath("$.variants[0].attributes[0].attributeValue").value("Đen"))
                .andExpect(jsonPath("$.priceRange.minPrice").value(1290000))
                .andExpect(jsonPath("$.inStock").value(true))
                .andExpect(jsonPath("$.variants[0].costPrice").doesNotExist())
                .andExpect(jsonPath("$.costPrice").doesNotExist());
    }

    @Test
    void shouldExcludeInactiveAndDraftVariantsFromPublicDetail() throws Exception {
        Product p = productRepository.saveAndFlush(new Product(
                category.getId(), null, "Product With Inactive Variant", "prod-inactive-variant",
                "Short", "Full", ProductStatus.ACTIVE, "SEO", "SEO"
        ));

        ProductVariant activeV = productVariantRepository.saveAndFlush(new ProductVariant(
                p.getId(), "SKU-ACTIVE", null, "Active", BigDecimal.valueOf(100000), null, null, "VND", VariantStatus.ACTIVE, 0
        ));
        ProductVariant draftV = productVariantRepository.saveAndFlush(new ProductVariant(
                p.getId(), "SKU-DRAFT", null, "Draft", BigDecimal.valueOf(50000), null, null, "VND", VariantStatus.DRAFT, 1
        ));
        ProductVariant archV = productVariantRepository.saveAndFlush(new ProductVariant(
                p.getId(), "SKU-ARCH", null, "Archived", BigDecimal.valueOf(30000), null, null, "VND", VariantStatus.ARCHIVED, 2
        ));

        mockMvc.perform(get("/api/v1/products/{slug}", "prod-inactive-variant"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.variants", hasSize(1)))
                .andExpect(jsonPath("$.variants[0].sku").value("SKU-ACTIVE"));
    }

    @Test
    void shouldReturn404WhenProductNotFoundOrNotActive() throws Exception {
        mockMvc.perform(get("/api/v1/products/{slug}", "non-existent-slug"))
                .andExpect(status().isNotFound());

        Product draftProduct = productRepository.saveAndFlush(new Product(
                category.getId(), null, "Draft Product", "draft-product",
                "Short", "Full", ProductStatus.DRAFT, "SEO", "SEO"
        ));

        mockMvc.perform(get("/api/v1/products/{slug}", "draft-product"))
                .andExpect(status().isNotFound());
    }
}
