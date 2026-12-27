package vn.homestore.api.catalog.media.api;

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
import vn.homestore.api.catalog.media.application.ImageStorage;
import vn.homestore.api.common.error.ResourceNotFoundException;

import java.io.IOException;
import java.time.Duration;

@RestController
public class ImageController {

    /** A stored picture never changes: a new upload always gets a new name. */
    private static final CacheControl KEEP_ONE_YEAR = CacheControl.maxAge(Duration.ofDays(365)).cachePublic().immutable();

    private static final MediaType WEBP = MediaType.parseMediaType("image/webp");

    private final ImageStorage imageStorage;

    public ImageController(ImageStorage imageStorage) {
        this.imageStorage = imageStorage;
    }

    @PostMapping("/api/v1/admin/images")
    @ResponseStatus(HttpStatus.CREATED)
    public UploadedImageResponse upload(@RequestParam("file") MultipartFile file) throws IOException {
        return new UploadedImageResponse(imageStorage.save(file.getBytes()));
    }

    @GetMapping("/api/v1/images/{fileName}")
    public ResponseEntity<Resource> show(@PathVariable String fileName) {
        FileSystemResource picture = imageStorage.find(fileName)
                .map(FileSystemResource::new)
                .orElseThrow(() -> new ResourceNotFoundException("Image not found"));
        return ResponseEntity.ok()
                .contentType(fileName.endsWith(".webp") ? WEBP : MediaType.IMAGE_JPEG).cacheControl(KEEP_ONE_YEAR).body(picture);
    }
}
