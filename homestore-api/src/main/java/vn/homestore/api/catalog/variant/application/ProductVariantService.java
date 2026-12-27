package vn.homestore.api.catalog.variant.application;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.homestore.api.catalog.product.domain.Product;
import vn.homestore.api.catalog.product.domain.ProductStatus;
import vn.homestore.api.catalog.product.infrastructure.ProductRepository;
import vn.homestore.api.catalog.productattribute.domain.ProductAttribute;
import vn.homestore.api.catalog.productattribute.infrastructure.ProductAttributeRepository;
import vn.homestore.api.catalog.productattribute.infrastructure.ProductAttributeValueRepository;
import vn.homestore.api.catalog.variant.api.CreateVariantRequest;
import vn.homestore.api.catalog.variant.api.UpdateVariantRequest;
import vn.homestore.api.catalog.variant.api.VariantAttributeAssignmentRequest;
import vn.homestore.api.catalog.variant.api.VariantAttributeAssignmentResponse;
import vn.homestore.api.catalog.variant.api.VariantResponse;
import vn.homestore.api.catalog.variant.domain.ProductVariant;
import vn.homestore.api.catalog.variant.domain.VariantAttributeValue;
import vn.homestore.api.catalog.variant.infrastructure.ProductVariantRepository;
import vn.homestore.api.catalog.variant.infrastructure.VariantAttributeValueRepository;
import vn.homestore.api.common.error.InvalidRequestException;
import vn.homestore.api.common.error.ResourceConflictException;
import vn.homestore.api.common.error.ResourceNotFoundException;
import vn.homestore.api.shop.infrastructure.ShopChangeLog;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@Transactional
public class ProductVariantService {

    private final ProductVariantRepository variantRepository;
    private final VariantAttributeValueRepository variantAttributeValueRepository;
    private final ProductRepository productRepository;
    private final ProductAttributeRepository productAttributeRepository;
    private final ProductAttributeValueRepository productAttributeValueRepository;
    private final ShopChangeLog changeLog;

    public ProductVariantService(
            ProductVariantRepository variantRepository,
            VariantAttributeValueRepository variantAttributeValueRepository,
            ProductRepository productRepository,
            ProductAttributeRepository productAttributeRepository,
            ProductAttributeValueRepository productAttributeValueRepository,
            ShopChangeLog changeLog
    ) {
        this.variantRepository = variantRepository;
        this.variantAttributeValueRepository = variantAttributeValueRepository;
        this.productRepository = productRepository;
        this.productAttributeRepository = productAttributeRepository;
        this.productAttributeValueRepository = productAttributeValueRepository;
        this.changeLog = changeLog;
    }

    public VariantResponse createVariant(Long productId, CreateVariantRequest request) {
        Product product = getActiveOrDraftProduct(productId);

        if (variantRepository.existsBySku(request.sku().trim())) {
            throw new ResourceConflictException("SKU already exists: " + request.sku());
        }

        validatePricing(request.price(), request.compareAtPrice(), request.costPrice());
        validateAttributeAssignments(productId, request.attributes());

        ProductVariant variant = new ProductVariant(
                product.getId(),
                request.sku().trim(),
                request.barcode() != null ? request.barcode().trim() : null,
                request.title().trim(),
                request.price(),
                request.compareAtPrice(),
                request.costPrice(),
                request.currency(),
                request.status(),
                request.sortOrder()
        );

        ProductVariant savedVariant = variantRepository.save(variant);

        List<VariantAttributeValue> savedAttributeValues = saveAttributeAssignments(savedVariant.getId(), request.attributes());

        List<VariantAttributeAssignmentResponse> attributeResponses = savedAttributeValues.stream()
                .map(vav -> new VariantAttributeAssignmentResponse(vav.getId(), vav.getProductAttributeId(), vav.getAttributeValueId()))
                .toList();

        return VariantResponse.from(savedVariant, attributeResponses);
    }

    public VariantResponse updateVariant(Long productId, Long variantId, UpdateVariantRequest request) {
        getActiveOrDraftProduct(productId);

        ProductVariant variant = variantRepository.findByIdAndProductId(variantId, productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product variant not found"));

        if (variantRepository.existsBySkuAndIdNot(request.sku().trim(), variantId)) {
            throw new ResourceConflictException("SKU already exists: " + request.sku());
        }

        validatePricing(request.price(), request.compareAtPrice(), request.costPrice());
        validateAttributeAssignments(productId, request.attributes());

        changeLog.priceChanged(variantId, variant.getPrice(), request.price());
        variant.update(
                request.sku().trim(),
                request.barcode() != null ? request.barcode().trim() : null,
                request.title().trim(),
                request.price(),
                request.compareAtPrice(),
                request.costPrice(),
                request.currency(),
                request.status(),
                request.sortOrder()
        );

        variantAttributeValueRepository.deleteAllByVariantId(variantId);
        List<VariantAttributeValue> savedAttributeValues = saveAttributeAssignments(variantId, request.attributes());

        List<VariantAttributeAssignmentResponse> attributeResponses = savedAttributeValues.stream()
                .map(vav -> new VariantAttributeAssignmentResponse(vav.getId(), vav.getProductAttributeId(), vav.getAttributeValueId()))
                .toList();

        return VariantResponse.from(variant, attributeResponses);
    }

    @Transactional(readOnly = true)
    public VariantResponse getVariant(Long productId, Long variantId) {
        ProductVariant variant = variantRepository.findByIdAndProductId(variantId, productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product variant not found"));

        List<VariantAttributeAssignmentResponse> attributeResponses = variantAttributeValueRepository.findAllByVariantId(variantId)
                .stream()
                .map(vav -> new VariantAttributeAssignmentResponse(vav.getId(), vav.getProductAttributeId(), vav.getAttributeValueId()))
                .toList();

        return VariantResponse.from(variant, attributeResponses);
    }

    @Transactional(readOnly = true)
    public List<VariantResponse> listVariants(Long productId) {
        if (!productRepository.existsById(productId)) {
            throw new ResourceNotFoundException("Product not found");
        }

        List<ProductVariant> variants = variantRepository.findAllByProductIdOrderBySortOrderAscIdAsc(productId);
        if (variants.isEmpty()) {
            return List.of();
        }

        List<Long> variantIds = variants.stream().map(ProductVariant::getId).toList();
        Map<Long, List<VariantAttributeValue>> groupedAttributes = variantAttributeValueRepository.findAllByVariantIdIn(variantIds)
                .stream()
                .collect(Collectors.groupingBy(VariantAttributeValue::getVariantId));

        return variants.stream()
                .map(v -> {
                    List<VariantAttributeValue> values = groupedAttributes.getOrDefault(v.getId(), List.of());
                    List<VariantAttributeAssignmentResponse> attrResponses = values.stream()
                            .map(vav -> new VariantAttributeAssignmentResponse(vav.getId(), vav.getProductAttributeId(), vav.getAttributeValueId()))
                            .toList();
                    return VariantResponse.from(v, attrResponses);
                })
                .toList();
    }

    public void archiveVariant(Long productId, Long variantId) {
        ProductVariant variant = variantRepository.findByIdAndProductId(variantId, productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product variant not found"));

        variant.archive();
        variantRepository.save(variant);
    }

    private Product getActiveOrDraftProduct(Long productId) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found"));

        if (product.getStatus() == ProductStatus.ARCHIVED) {
            throw new InvalidRequestException("Cannot modify variants of an archived product");
        }

        return product;
    }

    private void validatePricing(BigDecimal price, BigDecimal compareAtPrice, BigDecimal costPrice) {
        if (price != null && price.compareTo(BigDecimal.ZERO) < 0) {
            throw new InvalidRequestException("Price cannot be negative");
        }

        if (compareAtPrice != null) {
            if (compareAtPrice.compareTo(BigDecimal.ZERO) < 0) {
                throw new InvalidRequestException("Compare at price cannot be negative");
            }
            if (price != null && compareAtPrice.compareTo(price) < 0) {
                throw new InvalidRequestException("Compare at price cannot be less than price");
            }
        }

        if (costPrice != null && costPrice.compareTo(BigDecimal.ZERO) < 0) {
            throw new InvalidRequestException("Cost price cannot be negative");
        }
    }

    private void validateAttributeAssignments(Long productId, List<VariantAttributeAssignmentRequest> attributes) {
        if (attributes == null || attributes.isEmpty()) {
            return;
        }

        Set<Long> seenProductAttributes = new HashSet<>();

        for (VariantAttributeAssignmentRequest assignment : attributes) {
            if (!seenProductAttributes.add(assignment.productAttributeId())) {
                throw new InvalidRequestException("Duplicate product attribute in variant assignment: " + assignment.productAttributeId());
            }

            ProductAttribute pa = productAttributeRepository.findByIdAndProductId(assignment.productAttributeId(), productId)
                    .orElseThrow(() -> new InvalidRequestException("Product attribute assignment does not belong to this product"));

            if (!productAttributeValueRepository.existsByProductAttributeIdAndAttributeValueId(pa.getId(), assignment.attributeValueId())) {
                throw new InvalidRequestException("Attribute value " + assignment.attributeValueId() + " is not assigned to product attribute " + assignment.productAttributeId());
            }
        }
    }

    private List<VariantAttributeValue> saveAttributeAssignments(Long variantId, List<VariantAttributeAssignmentRequest> attributes) {
        if (attributes == null || attributes.isEmpty()) {
            return List.of();
        }

        List<VariantAttributeValue> values = new ArrayList<>();
        for (VariantAttributeAssignmentRequest req : attributes) {
            values.add(new VariantAttributeValue(variantId, req.productAttributeId(), req.attributeValueId()));
        }

        return variantAttributeValueRepository.saveAll(values);
    }
}
