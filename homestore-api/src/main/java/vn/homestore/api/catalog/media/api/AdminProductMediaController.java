package vn.homestore.api.catalog.media.api;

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
import vn.homestore.api.catalog.media.application.ProductMediaService;

import java.util.List;

@RestController
@RequestMapping("/api/v1/admin/products/{productId}/media")
public class AdminProductMediaController {

    private final ProductMediaService mediaService;

    public AdminProductMediaController(ProductMediaService mediaService) {
        this.mediaService = mediaService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ProductMediaResponse addMedia(
            @PathVariable Long productId,
            @Valid @RequestBody CreateProductMediaRequest request
    ) {
        return mediaService.addMedia(productId, request);
    }

    @GetMapping
    public List<ProductMediaResponse> listMedia(@PathVariable Long productId) {
        return mediaService.listMediaByProduct(productId);
    }

    @PutMapping("/{mediaId}")
    public ProductMediaResponse updateMedia(
            @PathVariable Long productId,
            @PathVariable Long mediaId,
            @Valid @RequestBody UpdateProductMediaRequest request
    ) {
        return mediaService.updateMedia(productId, mediaId, request);
    }

    @PutMapping("/{mediaId}/primary")
    public ProductMediaResponse setPrimaryMedia(
            @PathVariable Long productId,
            @PathVariable Long mediaId
    ) {
        return mediaService.setPrimaryMedia(productId, mediaId);
    }

    @DeleteMapping("/{mediaId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteMedia(
            @PathVariable Long productId,
            @PathVariable Long mediaId
    ) {
        mediaService.deleteMedia(productId, mediaId);
    }
}
