package vn.homestore.api.catalog.media.application;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.homestore.api.catalog.media.api.CreateProductMediaRequest;
import vn.homestore.api.catalog.media.api.ProductMediaResponse;
import vn.homestore.api.catalog.media.api.UpdateProductMediaRequest;
import vn.homestore.api.catalog.media.domain.ProductMedia;
import vn.homestore.api.catalog.media.infrastructure.ProductMediaRepository;
import vn.homestore.api.catalog.product.domain.Product;
import vn.homestore.api.catalog.product.domain.ProductStatus;
import vn.homestore.api.catalog.product.infrastructure.ProductRepository;
import vn.homestore.api.catalog.variant.infrastructure.ProductVariantRepository;
import vn.homestore.api.common.error.InvalidRequestException;
import vn.homestore.api.common.error.ResourceNotFoundException;

import java.util.List;

@Service
@Transactional
public class ProductMediaService {

    private final ProductMediaRepository mediaRepository;
    private final ProductRepository productRepository;
    private final ProductVariantRepository variantRepository;

    public ProductMediaService(
            ProductMediaRepository mediaRepository,
            ProductRepository productRepository,
            ProductVariantRepository variantRepository
    ) {
        this.mediaRepository = mediaRepository;
        this.productRepository = productRepository;
        this.variantRepository = variantRepository;
    }

    public ProductMediaResponse addMedia(Long productId, CreateProductMediaRequest request) {
        getActiveOrDraftProduct(productId);
        validateVariantOwnership(productId, request.variantId());

        boolean isPrimary = Boolean.TRUE.equals(request.isPrimary());
        if (isPrimary) {
            unsetExistingPrimaries(productId);
        }

        ProductMedia media = new ProductMedia(
                productId,
                request.variantId(),
                request.url().trim(),
                request.altText() != null ? request.altText().trim() : null,
                request.mediaType(),
                isPrimary,
                request.sortOrder()
        );

        ProductMedia saved = mediaRepository.save(media);
        return ProductMediaResponse.from(saved);
    }

    public ProductMediaResponse updateMedia(Long productId, Long mediaId, UpdateProductMediaRequest request) {
        getActiveOrDraftProduct(productId);
        validateVariantOwnership(productId, request.variantId());

        ProductMedia media = mediaRepository.findByIdAndProductId(mediaId, productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product media not found"));

        boolean isPrimary = Boolean.TRUE.equals(request.isPrimary());
        if (isPrimary && !media.isPrimary()) {
            unsetExistingPrimaries(productId);
        }

        media.update(
                request.variantId(),
                request.url().trim(),
                request.altText() != null ? request.altText().trim() : null,
                request.mediaType(),
                isPrimary,
                request.sortOrder()
        );

        ProductMedia saved = mediaRepository.save(media);
        return ProductMediaResponse.from(saved);
    }

    public ProductMediaResponse setPrimaryMedia(Long productId, Long mediaId) {
        getActiveOrDraftProduct(productId);

        ProductMedia media = mediaRepository.findByIdAndProductId(mediaId, productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product media not found"));

        unsetExistingPrimaries(productId);
        media.setPrimary(true);
        ProductMedia saved = mediaRepository.save(media);
        return ProductMediaResponse.from(saved);
    }

    public void deleteMedia(Long productId, Long mediaId) {
        getActiveOrDraftProduct(productId);

        ProductMedia media = mediaRepository.findByIdAndProductId(mediaId, productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product media not found"));

        mediaRepository.delete(media);
    }

    @Transactional(readOnly = true)
    public List<ProductMediaResponse> listMediaByProduct(Long productId) {
        if (!productRepository.existsById(productId)) {
            throw new ResourceNotFoundException("Product not found");
        }

        return mediaRepository.findAllByProductIdOrderByIsPrimaryDescSortOrderAscIdAsc(productId)
                .stream()
                .map(ProductMediaResponse::from)
                .toList();
    }

    private Product getActiveOrDraftProduct(Long productId) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found"));

        if (product.getStatus() == ProductStatus.ARCHIVED) {
            throw new InvalidRequestException("Cannot modify media of an archived product");
        }

        return product;
    }

    private void validateVariantOwnership(Long productId, Long variantId) {
        if (variantId != null && !variantRepository.findByIdAndProductId(variantId, productId).isPresent()) {
            throw new InvalidRequestException("Variant " + variantId + " does not belong to product " + productId);
        }
    }

    private void unsetExistingPrimaries(Long productId) {
        List<ProductMedia> primaries = mediaRepository.findAllByProductIdAndIsPrimaryTrue(productId);
        for (ProductMedia primary : primaries) {
            primary.setPrimary(false);
        }
        mediaRepository.saveAll(primaries);
    }
}
