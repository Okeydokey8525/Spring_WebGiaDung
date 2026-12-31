package vn.homestore.api.catalog.product.application;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.homestore.api.catalog.brand.domain.Brand;
import vn.homestore.api.catalog.brand.infrastructure.BrandRepository;
import vn.homestore.api.catalog.category.domain.Category;
import vn.homestore.api.catalog.category.infrastructure.CategoryRepository;
import vn.homestore.api.catalog.media.domain.ProductMedia;
import vn.homestore.api.catalog.media.infrastructure.ProductMediaRepository;
import vn.homestore.api.catalog.product.api.MerchantProductResponse;
import vn.homestore.api.catalog.product.api.PublicMediaResponse;
import vn.homestore.api.catalog.product.api.PublicProductAttributeResponse;
import vn.homestore.api.catalog.product.api.PublicProductDetailResponse;
import vn.homestore.api.catalog.product.api.PublicProductPageResponse;
import vn.homestore.api.catalog.product.api.PublicProductPriceRangeResponse;
import vn.homestore.api.catalog.product.api.PublicProductSummaryResponse;
import vn.homestore.api.catalog.product.api.PublicProductVariantResponse;
import vn.homestore.api.catalog.product.api.PublicVariantAttributeValueResponse;
import vn.homestore.api.catalog.product.api.TrendingProductsResponse;
import vn.homestore.api.catalog.product.domain.Product;
import vn.homestore.api.catalog.product.domain.ProductStatus;
import vn.homestore.api.catalog.product.infrastructure.ProductRepository;
import vn.homestore.api.catalog.product.infrastructure.ProductSearchRepository;
import vn.homestore.api.catalog.product.infrastructure.ProductViewRepository;
import vn.homestore.api.catalog.product.infrastructure.PublicProductAttributeQueryService;
import vn.homestore.api.catalog.promotion.application.PriceService;
import vn.homestore.api.catalog.promotion.domain.Offer;
import vn.homestore.api.catalog.variant.domain.ProductVariant;
import vn.homestore.api.catalog.variant.domain.VariantStatus;
import vn.homestore.api.catalog.variant.infrastructure.ProductVariantRepository;
import vn.homestore.api.common.error.InvalidRequestException;
import vn.homestore.api.common.error.ResourceNotFoundException;
import vn.homestore.api.common.text.SearchText;
import vn.homestore.api.inventory.domain.InventoryItem;
import vn.homestore.api.inventory.domain.InventoryStatus;
import vn.homestore.api.inventory.infrastructure.InventoryRepository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
public class PublicProductService {

    private static final int MAX_VIEWED = 8;

    private final ProductRepository productRepository;
    private final ProductSearchRepository productSearchRepository;
    private final ProductFinder productFinder;
    private final ProductViewRepository productViewRepository;
    private final CategoryRepository categoryRepository;
    private final BrandRepository brandRepository;
    private final ProductMediaRepository productMediaRepository;
    private final ProductVariantRepository productVariantRepository;
    private final InventoryRepository inventoryRepository;
    private final PublicProductAttributeQueryService attributeQueryService;
    private final PriceService priceService;

    public PublicProductService(
            ProductRepository productRepository,
            ProductSearchRepository productSearchRepository,
            ProductFinder productFinder,
            ProductViewRepository productViewRepository,
            CategoryRepository categoryRepository,
            BrandRepository brandRepository,
            ProductMediaRepository productMediaRepository,
            ProductVariantRepository productVariantRepository,
            InventoryRepository inventoryRepository,
            PublicProductAttributeQueryService attributeQueryService,
            PriceService priceService
    ) {
        this.productRepository = productRepository;
        this.productSearchRepository = productSearchRepository;
        this.productFinder = productFinder;
        this.productViewRepository = productViewRepository;
        this.categoryRepository = categoryRepository;
        this.brandRepository = brandRepository;
        this.productMediaRepository = productMediaRepository;
        this.productVariantRepository = productVariantRepository;
        this.inventoryRepository = inventoryRepository;
        this.attributeQueryService = attributeQueryService;
        this.priceService = priceService;
    }

    public PublicProductPageResponse listActiveProducts(ProductFilter filter, int page, int size) {
        if (page < 0) {
            throw new InvalidRequestException("Page index cannot be negative");
        }
        if (size <= 0 || size > 100) {
            throw new InvalidRequestException("Page size must be between 1 and 100");
        }
        if (filter.minPrice() != null && filter.maxPrice() != null && filter.minPrice().compareTo(filter.maxPrice()) > 0) {
            throw new InvalidRequestException("Minimum price cannot be greater than maximum price");
        }

        ProductFinder.Found found = productFinder.find(filter, page, size);
        ProductSearchRepository.Result result = found.result();
        return new PublicProductPageResponse(
                summarize(result.productIds(), result.matchingVariants()),
                page,
                size,
                result.total(),
                Math.toIntExact((result.total() + size - 1) / size),
                found.reading(),
                result.facets()
        );
    }

    public List<PublicProductSummaryResponse> listRelatedProducts(String slug, int size) {
        requireRowSize(size);
        Product product = productRepository.findBySlugAndStatus(slug.trim(), ProductStatus.ACTIVE)
                .orElseThrow(() -> new ResourceNotFoundException("Active product not found with slug: " + slug));
        return summarize(productSearchRepository.findNearest(List.of(product.getId()), size));
    }

    public List<MerchantProductResponse> merchantProducts(long after, int size) {
        return productSearchRepository.merchantProducts(after, size);
    }

    public List<MerchantProductResponse> merchantAudit(long after, int size) {
        return productSearchRepository.merchantProducts(after, size, true);
    }

    /** Slugs that are no longer on sale are skipped, because the list comes from an old visit. */
    public List<PublicProductSummaryResponse> suggestProducts(List<String> viewedSlugs, int size) {
        requireRowSize(size);
        List<Long> viewed = productRepository.findAllBySlugInAndStatus(
                        viewedSlugs.stream().limit(MAX_VIEWED).toList(), ProductStatus.ACTIVE).stream()
                .map(Product::getId)
                .toList();
        return viewed.isEmpty() ? List.of() : summarize(productSearchRepository.findNearest(viewed, size));
    }

    /** Cards for these products, in the same order. */
    public List<PublicProductSummaryResponse> listProducts(List<Long> productIds) {
        var allowed = productRepository.findAllByIdInAndStatus(productIds, ProductStatus.ACTIVE).stream()
                .map(Product::getId).collect(java.util.stream.Collectors.toSet());
        return summarize(productIds.stream().filter(allowed::contains).toList());
    }

    @Transactional
    public void countView(String slug, LocalDate day, boolean fromSearch) {
        productViewRepository.count(slug, day, fromSearch);
    }

    public TrendingProductsResponse trending(LocalDate today) {
        int limit = 6;
        List<Long> ranked = productViewRepository.trending(today.minusDays(6), today, limit);
        if (!ranked.isEmpty()) return new TrendingProductsResponse(summarize(ranked), true);
        ProductFilter defaults = new ProductFilter(null, null, null, null, null, false, false,
                ProductSort.DEFAULT, List.of(), false);
        return new TrendingProductsResponse(listActiveProducts(defaults, 0, limit).items(), false);
    }

    /** @param kinds categories the text talks about, with how strongly */
    public List<PublicProductSummaryResponse> listMentionedProducts(Map<Long, Integer> kinds, String text, int size) {
        requireRowSize(size);
        return summarize(productSearchRepository.findMentioned(kinds, SearchText.normalize(text), size));
    }

    private static void requireRowSize(int size) {
        if (size <= 0 || size > 12) {
            throw new InvalidRequestException("Related product count must be between 1 and 12");
        }
    }

    /** Loads the products of one page and everything their cards show, keeping the order of {@code productIds}. */
    private List<PublicProductSummaryResponse> summarize(List<Long> productIds) {
        return summarize(productIds, Map.of());
    }

    private List<PublicProductSummaryResponse> summarize(List<Long> productIds, Map<Long, List<Long>> matchingVariants) {
        if (productIds.isEmpty()) {
            return List.of();
        }
        List<Product> products = productRepository.findAllById(productIds).stream()
                .sorted(Comparator.comparingInt(product -> productIds.indexOf(product.getId())))
                .toList();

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
        Map<Long, List<ProductVariant>> variantsMap = productVariantRepository
                .findAllByProductIdInAndStatus(productIds, VariantStatus.ACTIVE).stream()
                .collect(Collectors.groupingBy(ProductVariant::getProductId));

        List<ProductVariant> allVariants = variantsMap.values().stream().flatMap(List::stream).toList();
        List<Long> allVariantIds = allVariants.stream().map(ProductVariant::getId).toList();
        Map<Long, Offer> offers = priceService.offersToday(allVariants);

        Map<Long, InventoryItem> inventoryMap = inventoryRepository.findAllByVariantIdIn(allVariantIds).stream()
                .collect(Collectors.toMap(InventoryItem::getVariantId, i -> i, (a, b) -> a));

        return products.stream()
                .map(p -> {
                    Category cat = p.getCategoryId() != null ? categoryMap.get(p.getCategoryId()) : null;
                    Brand br = p.getBrandId() != null ? brandMap.get(p.getBrandId()) : null;

                    List<ProductMedia> mediaList = mediaMap.getOrDefault(p.getId(), List.of());
                    PublicMediaResponse thumbnail = getPrimaryThumbnail(mediaList);

                    List<ProductVariant> variants = variantsMap.getOrDefault(p.getId(), List.of());
                    List<Long> matchingIds = matchingVariants.get(p.getId());
                    List<Long> preferredFirst = List.of();
                    if (matchingIds != null) {
                        variants = variants.stream().filter(variant -> matchingIds.contains(variant.getId()))
                                .sorted(Comparator
                                        .comparing((ProductVariant variant) -> !isInStock(variant, inventoryMap)
                                                || offers.get(variant.getId()).price().signum() <= 0)
                                        .thenComparing(variant -> offers.get(variant.getId()).price())
                                        .thenComparing(ProductVariant::getSortOrder)
                                        .thenComparing(ProductVariant::getId))
                                .toList();
                        preferredFirst = variants.stream().map(ProductVariant::getId).toList();
                        if (!preferredFirst.isEmpty()) {
                            Long preferred = preferredFirst.get(0);
                            PublicMediaResponse own = getPrimaryThumbnail(mediaList.stream()
                                    .filter(media -> preferred.equals(media.getVariantId())).toList());
                            if (own != null) thumbnail = own;
                        }
                    }
                    PublicProductPriceRangeResponse priceRange = computePriceRange(variants, offers);
                    boolean inStock = computeInStock(variants, inventoryMap);
                    return PublicProductSummaryResponse.from(p, cat, br, thumbnail, priceRange, inStock,
                            variants.size() > 1, preferredFirst);
                })
                .toList();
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

        Map<Long, Offer> offers = priceService.offersToday(variants);

        Map<Long, List<PublicVariantAttributeValueResponse>> variantAttrMap = attributeQueryService.getVariantAttributes(variantIds);

        List<PublicProductVariantResponse> variantResponses = variants.stream()
                .map(v -> {
                    Offer offer = offers.get(v.getId());
                    InventoryItem inv = inventoryMap.get(v.getId());
                    int available = inv != null ? inv.getAvailableQuantity() : 0;
                    boolean inStock = inv == null || inv.getStatus() != InventoryStatus.OUT_OF_STOCK;
                    List<PublicVariantAttributeValueResponse> attrs = variantAttrMap.getOrDefault(v.getId(), List.of());

                    return new PublicProductVariantResponse(
                            v.getId(),
                            v.getSku(),
                            v.getBarcode(),
                            v.getTitle(),
                            offer.price(),
                            offer.oldPrice(),
                            offer.discountPercent(),
                            offer.endsOn(),
                            v.getCurrency(),
                            inStock,
                            available,
                            attrs
                    );
                })
                .toList();

        PublicProductPriceRangeResponse priceRange = computePriceRange(variants, offers);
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

    private PublicProductPriceRangeResponse computePriceRange(
            List<ProductVariant> variants, Map<Long, Offer> offers) {
        if (variants.isEmpty()) {
            return null;
        }

        List<Offer> prices = variants.stream().map(variant -> offers.get(variant.getId()))
                .sorted(Comparator.comparing(Offer::price))
                .toList();
        Offer cheapest = prices.get(0);
        Offer mostReduced = prices.stream().max(Comparator.comparingInt(Offer::discountPercent)).orElse(cheapest);
        BigDecimal maxCompare = prices.stream().map(Offer::oldPrice).filter(Objects::nonNull)
                .max(BigDecimal::compareTo).orElse(null);

        String currency = variants.stream().map(ProductVariant::getCurrency).filter(Objects::nonNull).findFirst().orElse("VND");

        return new PublicProductPriceRangeResponse(
                cheapest.price(), prices.get(prices.size() - 1).price(), cheapest.oldPrice(), maxCompare,
                mostReduced.discountPercent(), mostReduced.endsOn(), currency);
    }

    private boolean computeInStock(List<ProductVariant> variants, Map<Long, InventoryItem> inventoryMap) {
        return variants.stream().anyMatch(variant -> isInStock(variant, inventoryMap));
    }

    private boolean isInStock(ProductVariant variant, Map<Long, InventoryItem> inventoryMap) {
        InventoryItem inv = inventoryMap.get(variant.getId());
        return inv == null || inv.getStatus() != InventoryStatus.OUT_OF_STOCK;
    }
}
