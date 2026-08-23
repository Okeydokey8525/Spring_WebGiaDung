package vn.homestore.api.catalog.product.application;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.homestore.api.catalog.brand.domain.Brand;
import vn.homestore.api.catalog.brand.infrastructure.BrandRepository;
import vn.homestore.api.catalog.category.domain.Category;
import vn.homestore.api.catalog.category.infrastructure.CategoryRepository;
import vn.homestore.api.catalog.media.domain.ProductMedia;
import vn.homestore.api.catalog.media.infrastructure.ProductMediaRepository;
import vn.homestore.api.catalog.product.api.PublicMediaResponse;
import vn.homestore.api.catalog.product.api.PublicProductAttributeResponse;
import vn.homestore.api.catalog.product.api.PublicProductDetailResponse;
import vn.homestore.api.catalog.product.api.PublicProductPageResponse;
import vn.homestore.api.catalog.product.api.PublicProductPriceRangeResponse;
import vn.homestore.api.catalog.product.api.PublicProductSummaryResponse;
import vn.homestore.api.catalog.product.api.PublicProductVariantResponse;
import vn.homestore.api.catalog.product.api.PublicVariantAttributeValueResponse;
import vn.homestore.api.catalog.product.domain.Product;
import vn.homestore.api.catalog.product.domain.ProductStatus;
import vn.homestore.api.catalog.product.infrastructure.ProductRepository;
import vn.homestore.api.catalog.product.infrastructure.PublicProductAttributeQueryService;
import vn.homestore.api.catalog.variant.domain.ProductVariant;
import vn.homestore.api.catalog.variant.domain.VariantStatus;
import vn.homestore.api.catalog.variant.infrastructure.ProductVariantRepository;
import vn.homestore.api.common.error.InvalidRequestException;
import vn.homestore.api.common.error.ResourceNotFoundException;
import vn.homestore.api.inventory.domain.InventoryItem;
import vn.homestore.api.inventory.domain.InventoryStatus;
import vn.homestore.api.inventory.infrastructure.InventoryRepository;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
public class PublicProductService {

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final BrandRepository brandRepository;
    private final ProductMediaRepository productMediaRepository;
    private final ProductVariantRepository productVariantRepository;
    private final InventoryRepository inventoryRepository;
    private final PublicProductAttributeQueryService attributeQueryService;

    public PublicProductService(
            ProductRepository productRepository,
            CategoryRepository categoryRepository,
            BrandRepository brandRepository,
            ProductMediaRepository productMediaRepository,
            ProductVariantRepository productVariantRepository,
            InventoryRepository inventoryRepository,
            PublicProductAttributeQueryService attributeQueryService
    ) {
        this.productRepository = productRepository;
        this.categoryRepository = categoryRepository;
        this.brandRepository = brandRepository;
        this.productMediaRepository = productMediaRepository;
        this.productVariantRepository = productVariantRepository;
        this.inventoryRepository = inventoryRepository;
        this.attributeQueryService = attributeQueryService;
    }

    public PublicProductPageResponse listActiveProducts(int page, int size) {
        if (page < 0) {
            throw new InvalidRequestException("Page index cannot be negative");
        }
        if (size <= 0 || size > 100) {
            throw new InvalidRequestException("Page size must be between 1 and 100");
        }

        Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
        Page<Product> productPage = productRepository.findAllByStatus(ProductStatus.ACTIVE, pageable);

        List<Product> products = productPage.getContent();
        if (products.isEmpty()) {
            return new PublicProductPageResponse(
                    List.of(),
                    productPage.getNumber(),
                    productPage.getSize(),
                    productPage.getTotalElements(),
                    productPage.getTotalPages()
            );
        }

        List<Long> productIds = products.stream().map(Product::getId).toList();

        // 1. Batch query categories
        Set<Long> categoryIds = products.stream()
                .map(Product::getCategoryId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
        Map<Long, Category> categoryMap = categoryRepository.findAllById(categoryIds).stream()
                .collect(Collectors.toMap(Category::getId, c -> c));

        // 2. Batch query brands
        Set<Long> brandIds = products.stream()
                .map(Product::getBrandId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
        Map<Long, Brand> brandMap = brandRepository.findAllById(brandIds).stream()
                .collect(Collectors.toMap(Brand::getId, b -> b));

        // 3. Batch query media for thumbnails
        Map<Long, List<ProductMedia>> mediaMap = productMediaRepository.findAllByProductIdIn(productIds).stream()
                .collect(Collectors.groupingBy(ProductMedia::getProductId));

        // 4. Batch query active variants for pricing & stock
        Map<Long, List<ProductVariant>> variantsMap = productVariantRepository.findAll().stream()
                .filter(v -> productIds.contains(v.getProductId()) && v.getStatus() == VariantStatus.ACTIVE)
                .collect(Collectors.groupingBy(ProductVariant::getProductId));

        List<Long> allVariantIds = variantsMap.values().stream()
                .flatMap(List::stream)
                .map(ProductVariant::getId)
                .toList();

        Map<Long, InventoryItem> inventoryMap = inventoryRepository.findAllByVariantIdIn(allVariantIds).stream()
                .collect(Collectors.toMap(InventoryItem::getVariantId, i -> i, (a, b) -> a));

        List<PublicProductSummaryResponse> items = products.stream()
                .map(p -> {
                    Category cat = p.getCategoryId() != null ? categoryMap.get(p.getCategoryId()) : null;
                    Brand br = p.getBrandId() != null ? brandMap.get(p.getBrandId()) : null;

                    List<ProductMedia> mediaList = mediaMap.getOrDefault(p.getId(), List.of());
                    PublicMediaResponse thumbnail = getPrimaryThumbnail(mediaList);

                    List<ProductVariant> variants = variantsMap.getOrDefault(p.getId(), List.of());
                    PublicProductPriceRangeResponse priceRange = computePriceRange(variants);
                    boolean inStock = computeInStock(variants, inventoryMap);
                    boolean hasVariants = variants.size() > 1;

                    return PublicProductSummaryResponse.from(p, cat, br, thumbnail, priceRange, inStock, hasVariants);
                })
                .toList();

        return new PublicProductPageResponse(
                items,
                productPage.getNumber(),
                productPage.getSize(),
                productPage.getTotalElements(),
                productPage.getTotalPages()
        );
    }

    public PublicProductDetailResponse getActiveProductBySlug(String slug) {
        if (slug == null || slug.isBlank()) {
            throw new InvalidRequestException("Product slug cannot be empty");
        }

        Product product = productRepository.findBySlugAndStatus(slug.trim(), ProductStatus.ACTIVE)
                .orElseThrow(() -> new ResourceNotFoundException("Active product not found with slug: " + slug));

        Category category = product.getCategoryId() != null
                ? categoryRepository.findById(product.getCategoryId()).orElse(null)
                : null;

        Brand brand = product.getBrandId() != null
                ? brandRepository.findById(product.getBrandId()).orElse(null)
                : null;

        // Attributes
        List<PublicProductAttributeResponse> attributes = attributeQueryService.getAttributesForProduct(product.getId());

        // Media
        List<ProductMedia> mediaList = productMediaRepository.findAllByProductIdOrderByIsPrimaryDescSortOrderAscIdAsc(product.getId());
        List<PublicMediaResponse> mediaResponses = mediaList.stream().map(PublicMediaResponse::from).toList();

        // Variants
        List<ProductVariant> variants = productVariantRepository.findAllByProductIdOrderBySortOrderAscIdAsc(product.getId()).stream()
                .filter(v -> v.getStatus() == VariantStatus.ACTIVE)
                .toList();

        List<Long> variantIds = variants.stream().map(ProductVariant::getId).toList();

        Map<Long, InventoryItem> inventoryMap = inventoryRepository.findAllByVariantIdIn(variantIds).stream()
                .collect(Collectors.toMap(InventoryItem::getVariantId, i -> i, (a, b) -> a));

        Map<Long, List<PublicVariantAttributeValueResponse>> variantAttrMap = attributeQueryService.getVariantAttributes(variantIds);

        List<PublicProductVariantResponse> variantResponses = variants.stream()
                .map(v -> {
                    InventoryItem inv = inventoryMap.get(v.getId());
                    int available = inv != null ? inv.getAvailableQuantity() : 0;
                    boolean inStock = inv == null || inv.getStatus() != InventoryStatus.OUT_OF_STOCK;
                    List<PublicVariantAttributeValueResponse> attrs = variantAttrMap.getOrDefault(v.getId(), List.of());

                    return new PublicProductVariantResponse(
                            v.getId(),
                            v.getSku(),
                            v.getBarcode(),
                            v.getTitle(),
                            v.getPrice(),
                            v.getCompareAtPrice(),
                            v.getCurrency(),
                            inStock,
                            available,
                            attrs
                    );
                })
                .toList();

        PublicProductPriceRangeResponse priceRange = computePriceRange(variants);
        boolean inStock = computeInStock(variants, inventoryMap);

        return PublicProductDetailResponse.from(
                product,
                category,
                brand,
                attributes,
                mediaResponses,
                variantResponses,
                priceRange,
                inStock
        );
    }

    private PublicMediaResponse getPrimaryThumbnail(List<ProductMedia> mediaList) {
        if (mediaList.isEmpty()) {
            return null;
        }
        return mediaList.stream()
                .filter(ProductMedia::isPrimary)
                .findFirst()
                .or(() -> mediaList.stream().findFirst())
                .map(PublicMediaResponse::from)
                .orElse(null);
    }

    private PublicProductPriceRangeResponse computePriceRange(List<ProductVariant> variants) {
        if (variants.isEmpty()) {
            return null;
        }

        BigDecimal minPrice = variants.stream().map(ProductVariant::getPrice).filter(Objects::nonNull).min(BigDecimal::compareTo).orElse(BigDecimal.ZERO);
        BigDecimal maxPrice = variants.stream().map(ProductVariant::getPrice).filter(Objects::nonNull).max(BigDecimal::compareTo).orElse(BigDecimal.ZERO);

        BigDecimal minCompare = variants.stream().map(ProductVariant::getCompareAtPrice).filter(Objects::nonNull).min(BigDecimal::compareTo).orElse(null);
        BigDecimal maxCompare = variants.stream().map(ProductVariant::getCompareAtPrice).filter(Objects::nonNull).max(BigDecimal::compareTo).orElse(null);

        String currency = variants.stream().map(ProductVariant::getCurrency).filter(Objects::nonNull).findFirst().orElse("VND");

        return new PublicProductPriceRangeResponse(minPrice, maxPrice, minCompare, maxCompare, currency);
    }

    private boolean computeInStock(List<ProductVariant> variants, Map<Long, InventoryItem> inventoryMap) {
        if (variants.isEmpty()) {
            return false;
        }

        return variants.stream().anyMatch(v -> {
            InventoryItem inv = inventoryMap.get(v.getId());
            if (inv == null) {
                return true; // default available if untracked
            }
            return inv.getStatus() != InventoryStatus.OUT_OF_STOCK;
        });
    }
}
