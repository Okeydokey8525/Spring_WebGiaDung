package vn.homestore.api.catalog.variant.api;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import vn.homestore.api.catalog.variant.application.ProductVariantService;

import java.util.List;

@RestController
@RequestMapping("/api/v1/admin/products/{productId}/variants")
public class AdminProductVariantController {

    private final ProductVariantService variantService;

    public AdminProductVariantController(ProductVariantService variantService) {
        this.variantService = variantService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public VariantResponse createVariant(
            @PathVariable Long productId,
            @Valid @RequestBody CreateVariantRequest request
    ) {
        return variantService.createVariant(productId, request);
    }

    @GetMapping
    public List<VariantResponse> listVariants(@PathVariable Long productId) {
        return variantService.listVariants(productId);
    }

    @GetMapping("/{variantId}")
    public VariantResponse getVariant(
            @PathVariable Long productId,
            @PathVariable Long variantId
    ) {
        return variantService.getVariant(productId, variantId);
    }

    @PutMapping("/{variantId}")
    public VariantResponse updateVariant(
            @PathVariable Long productId,
            @PathVariable Long variantId,
            @Valid @RequestBody UpdateVariantRequest request
    ) {
        return variantService.updateVariant(productId, variantId, request);
    }

    @DeleteMapping("/{variantId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void archiveVariant(
            @PathVariable Long productId,
            @PathVariable Long variantId
    ) {
        variantService.archiveVariant(productId, variantId);
    }
}
