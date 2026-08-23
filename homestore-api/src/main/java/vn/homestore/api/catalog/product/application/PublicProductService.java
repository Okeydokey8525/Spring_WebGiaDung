package vn.homestore.api.catalog.product.application;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.homestore.api.catalog.brand.domain.Brand;
import vn.homestore.api.catalog.brand.infrastructure.BrandRepository;
import vn.homestore.api.catalog.category.domain.Category;
import vn.homestore.api.catalog.category.infrastructure.CategoryRepository;
import vn.homestore.api.catalog.product.api.PublicProductAttributeResponse;
import vn.homestore.api.catalog.product.api.PublicProductDetailResponse;
import vn.homestore.api.catalog.product.api.PublicProductPageResponse;
import vn.homestore.api.catalog.product.api.PublicProductSummaryResponse;
import vn.homestore.api.catalog.product.domain.Product;
import vn.homestore.api.catalog.product.domain.ProductStatus;
import vn.homestore.api.catalog.product.infrastructure.ProductRepository;
import vn.homestore.api.catalog.product.infrastructure.PublicProductAttributeQueryService;
import vn.homestore.api.common.error.InvalidRequestException;
import vn.homestore.api.common.error.ResourceNotFoundException;

import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
public class PublicProductService {

    private static final int MAX_PAGE_SIZE = 100;

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final BrandRepository brandRepository;
    private final PublicProductAttributeQueryService attributeQueryService;

    public PublicProductService(
            ProductRepository productRepository,
            CategoryRepository categoryRepository,
            BrandRepository brandRepository,
            PublicProductAttributeQueryService attributeQueryService
    ) {
        this.productRepository = productRepository;
        this.categoryRepository = categoryRepository;
        this.brandRepository = brandRepository;
        this.attributeQueryService = attributeQueryService;
    }

    public PublicProductPageResponse listActiveProducts(int page, int size) {
        if (page < 0) {
            throw new InvalidRequestException("Page must be greater than or equal to 0");
        }
        if (size < 1 || size > MAX_PAGE_SIZE) {
            throw new InvalidRequestException("Size must be between 1 and 100");
        }

        PageRequest pageRequest = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "id"));
        Page<Product> products = productRepository.findAllByStatus(ProductStatus.ACTIVE, pageRequest);

        // Chống N+1 query: Fetch sỉ toàn bộ category và brand có trong page
        Set<Long> categoryIds = products.getContent().stream()
                .map(Product::getCategoryId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
        Set<Long> brandIds = products.getContent().stream()
                .map(Product::getBrandId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());

        Map<Long, Category> categoryMap = categoryRepository.findAllById(categoryIds).stream()
                .collect(Collectors.toMap(Category::getId, c -> c));
        Map<Long, Brand> brandMap = brandRepository.findAllById(brandIds).stream()
                .collect(Collectors.toMap(Brand::getId, b -> b));

        List<PublicProductSummaryResponse> items = products.getContent().stream()
                .map(product -> PublicProductSummaryResponse.from(
                        product,
                        categoryMap.get(product.getCategoryId()),
                        product.getBrandId() != null ? brandMap.get(product.getBrandId()) : null
                ))
                .toList();

        return new PublicProductPageResponse(
                items,
                products.getNumber(),
                products.getSize(),
                products.getTotalElements(),
                products.getTotalPages()
        );
    }

    public PublicProductDetailResponse getActiveProductBySlug(String slug) {
        Product product = productRepository.findBySlugAndStatus(slug, ProductStatus.ACTIVE)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found"));

        Category category = categoryRepository.findById(product.getCategoryId()).orElse(null);
        Brand brand = product.getBrandId() != null ? brandRepository.findById(product.getBrandId()).orElse(null) : null;
        
        List<PublicProductAttributeResponse> attributes = attributeQueryService.getAttributesForProduct(product.getId());

        return PublicProductDetailResponse.from(product, category, brand, attributes);
    }
}
