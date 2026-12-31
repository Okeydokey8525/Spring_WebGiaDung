package vn.homestore.api.shop.api;

import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import vn.homestore.api.catalog.media.api.UploadedImageResponse;
import vn.homestore.api.common.error.InvalidRequestException;
import vn.homestore.api.common.error.ResourceNotFoundException;
import vn.homestore.api.common.web.PublicRequestLimits;
import vn.homestore.api.shop.application.ShopSettingsService;
import vn.homestore.api.shop.infrastructure.TransferQrStorage;

import java.io.IOException;
import java.security.Principal;

@RestController
public class TransferQrController {
    private final TransferQrStorage storage;
    private final ShopSettingsService shop;
    private final PublicRequestLimits limits;

    public TransferQrController(TransferQrStorage storage, ShopSettingsService shop, PublicRequestLimits limits) {
        this.storage = storage;
        this.shop = shop;
        this.limits = limits;
    }

    @PostMapping("/api/v1/admin/shop/transfer-image")
    @ResponseStatus(HttpStatus.CREATED)
    public UploadedImageResponse upload(@RequestParam("file") MultipartFile file, Principal user) throws IOException {
        limits.use("transfer-qr-upload", user.getName(), 12);
        if (file.isEmpty() || file.getSize() > 2_000_000) {
            throw new InvalidRequestException("Chọn ảnh mã QR JPG hoặc PNG tối đa 2 MB.");
        }
        return new UploadedImageResponse(storage.save(file.getBytes()));
    }

    @GetMapping(TransferQrStorage.PUBLIC_PATH + "/{name}")
    public ResponseEntity<Resource> image(@PathVariable String name) {
        if (!shop.usesQr(TransferQrStorage.url(name))) {
            throw new ResourceNotFoundException("Không tìm thấy ảnh mã QR.");
        }
        var picture = storage.find(name).map(FileSystemResource::new)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy ảnh mã QR."));
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).contentType(MediaType.IMAGE_PNG).body(picture);
    }
}
