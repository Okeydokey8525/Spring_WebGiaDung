package vn.homestore.api.catalog.goods.application;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.homestore.api.catalog.goods.api.GoodsPageResponse;
import vn.homestore.api.catalog.goods.api.GoodsResponse;
import vn.homestore.api.catalog.goods.api.SaveGoodsRequest;
import vn.homestore.api.catalog.goods.infrastructure.GoodsListRepository;
import vn.homestore.api.catalog.media.application.ImageStorage;
import vn.homestore.api.catalog.media.domain.MediaType;
import vn.homestore.api.catalog.media.domain.ProductMedia;
import vn.homestore.api.catalog.media.infrastructure.ProductMediaRepository;
import vn.homestore.api.catalog.product.api.CreateProductRequest;
import vn.homestore.api.catalog.product.api.UpdateProductRequest;
import vn.homestore.api.catalog.product.application.ProductService;
import vn.homestore.api.catalog.product.application.ProductSlugService;
import vn.homestore.api.catalog.product.domain.Product;
import vn.homestore.api.catalog.product.domain.ProductStatus;
import vn.homestore.api.catalog.product.infrastructure.ProductRepository;
import vn.homestore.api.catalog.variant.domain.ProductVariant;
import vn.homestore.api.catalog.variant.domain.VariantStatus;
import vn.homestore.api.catalog.variant.infrastructure.ProductVariantRepository;
import vn.homestore.api.common.error.InvalidRequestException;
import vn.homestore.api.common.error.ResourceConflictException;
import vn.homestore.api.common.error.ResourceNotFoundException;
import vn.homestore.api.common.text.PictureText;
import vn.homestore.api.inventory.api.AdjustStockRequest;
import vn.homestore.api.inventory.api.UpdateInventoryRequest;
import vn.homestore.api.inventory.application.InventoryService;
import vn.homestore.api.inventory.domain.InventoryItem;
import vn.homestore.api.inventory.infrastructure.InventoryRepository;
import vn.homestore.api.shop.infrastructure.ShopChangeLog;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

/** Saves one screen of the owner's goods form. Everything the owner does not type (code, address, order) is filled in here. */
@Service
@Transactional
public class GoodsService {

    private static final int LOW_STOCK_THRESHOLD = 5;
    private static final int MAX_DESCRIPTION_PICTURES = 20;

    private final GoodsListRepository listRepository;
    private final ProductService productService;
    private final ProductSlugService slugService;
    private final ProductRepository productRepository;
    private final ProductVariantRepository variantRepository;
    private final ProductMediaRepository mediaRepository;
    private final InventoryService inventoryService;
    private final InventoryRepository inventoryRepository;
    private final ImageStorage imageStorage;
    private final SpecService specService;
    private final ShopChangeLog changeLog;

    public GoodsService(
            GoodsListRepository listRepository,
            ProductService productService,
            ProductSlugService slugService,
            ProductRepository productRepository,
            ProductVariantRepository variantRepository,
            ProductMediaRepository mediaRepository,
            InventoryService inventoryService,
            InventoryRepository inventoryRepository,
            ImageStorage imageStorage,
            SpecService specService,
            ShopChangeLog changeLog
    ) {
        this.listRepository = listRepository;
        this.productService = productService;
        this.slugService = slugService;
        this.productRepository = productRepository;
        this.variantRepository = variantRepository;
        this.mediaRepository = mediaRepository;
        this.inventoryService = inventoryService;
        this.inventoryRepository = inventoryRepository;
        this.imageStorage = imageStorage;
        this.specService = specService;
        this.changeLog = changeLog;
    }

    @Transactional(readOnly = true)
    public GoodsPageResponse list(String query, GoodsTab tab, int page, int size) {
        return listRepository.find(query, tab, page, size);
    }

    @Transactional(readOnly = true)
    public Long suggestCategory(String name) {
        return listRepository.suggestCategory(name).orElse(null);
    }

    @Transactional(readOnly = true)
    public GoodsResponse get(Long id) {
        return toResponse(findProduct(id));
    }

    /** The name is also what stops a repeated tap from posting the same goods twice. */
    public GoodsResponse create(SaveGoodsRequest request) {
        validateKinds(request.kinds());
        validateDescription(request.description());
        String slug = slugService.determineSlug(null, request.name());
        if (productRepository.existsBySlug(slug)) {
            throw nameTaken(request.name());
        }

        Long id;
        try {
            id = productService.createProduct(new CreateProductRequest(
                    request.categoryId(), request.brandId(), request.name(), slug, request.shortDescription(),
                    request.description(), request.onSale() ? ProductStatus.ACTIVE : ProductStatus.INACTIVE,
                    null, null)).id();
        } catch (ResourceConflictException ex) {
            throw nameTaken(request.name());
        }

        return saveDetails(findProduct(id), request);
    }

    /** The web address stays the same even when the name changes, so links already shared keep working. */
    public GoodsResponse update(Long id, SaveGoodsRequest request) {
        validateKinds(request.kinds());
        validateDescription(request.description());
        Product product = findProduct(id);
        productService.updateProduct(id, new UpdateProductRequest(
                request.categoryId(), request.brandId(), request.name(), product.getSlug(),
                request.shortDescription(), request.description(), statusFor(product, request.onSale()),
                product.getSeoTitle(), product.getSeoDescription()));
        return saveDetails(product, request);
    }

    private GoodsResponse saveDetails(Product product, SaveGoodsRequest request) {
        savePackage(product, request);
        SavedKinds kinds = saveKinds(product, request.kinds());
        savePictures(product, request.images(), kinds.pictures());
        if (request.specs() != null) {
            specService.save(product.getId(), request.specs());
        }
        specService.assignDiameters(product.getId(), kinds.diameters());
        return toResponse(product);
    }

    public GoodsResponse setOnSale(Long id, boolean onSale) {
        Product product = findProduct(id);
        product.changeStatus(statusFor(product, onSale));
        return toResponse(productRepository.save(product));
    }

    private Product findProduct(Long id) {
        return productRepository.findById(id)
                .filter(product -> product.getStatus() != ProductStatus.ARCHIVED)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy món này."));
    }

    private static ProductStatus statusFor(Product product, boolean onSale) {
        if (onSale) {
            return ProductStatus.ACTIVE;
        }
        return product.getStatus() == ProductStatus.DRAFT ? ProductStatus.DRAFT : ProductStatus.INACTIVE;
    }

    private static ResourceConflictException nameTaken(String name) {
        return new ResourceConflictException("Shop đã có món \"" + name.trim()
                + "\". Thêm cỡ hoặc màu vào tên cho khác, hoặc mở món cũ để sửa.");
    }

    private static void validateKinds(List<SaveGoodsRequest.Kind> kinds) {
        Set<String> titles = new HashSet<>();
        Set<String> skus = new HashSet<>();
        for (SaveGoodsRequest.Kind kind : kinds) {
            if (kind.sku() != null && (kind.id() != null || !skus.add(kind.sku().toUpperCase(Locale.ROOT)))) {
                throw new InvalidRequestException("SKU trùng hoặc đang được dùng để sửa loại đã có.");
            }
            if (kind.diameterCm() != null && kind.id() != null) {
                throw new InvalidRequestException("Đường kính theo loại chỉ nhập khi tạo loại mới.");
            }
            if (kind.compareAtPrice() != null && kind.compareAtPrice().compareTo(kind.price()) <= 0) {
                throw new InvalidRequestException("Giá cũ phải cao hơn giá bán. Không giảm giá thì để trống giá cũ.");
            }
            if (kinds.size() > 1) {
                if (kind.title() == null || kind.title().isBlank()) {
                    throw new InvalidRequestException("Nhập tên cho từng loại, ví dụ: cỡ lớn, màu xanh.");
                }
                if (!titles.add(kind.title().trim().toLowerCase(Locale.ROOT))) {
                    throw new InvalidRequestException("Có hai loại trùng tên \"" + kind.title().trim() + "\".");
                }
            }
        }
    }

    private void validateDescription(String description) {
        List<String> pictures = description == null ? List.of() : PictureText.pictures(description);
        if (pictures.size() > MAX_DESCRIPTION_PICTURES) {
            throw new InvalidRequestException("Phần kể thêm đặt nhiều nhất " + MAX_DESCRIPTION_PICTURES + " ảnh.");
        }
        if (!pictures.stream().allMatch(imageStorage::holds)) {
            throw new InvalidRequestException("Có ảnh trong phần kể thêm chưa tải lên xong. Chọn lại ảnh đó.");
        }
    }

    private void savePackage(Product product, SaveGoodsRequest request) {
        product.describePackage(request.weightGrams(), request.lengthCm(), request.widthCm(), request.heightCm());
        productRepository.save(product);
    }

    private record SavedKinds(Map<String, Long> pictures, Map<Long, Integer> diameters) {}

    private SavedKinds saveKinds(Product product, List<SaveGoodsRequest.Kind> kinds) {
        List<ProductVariant> stored = variantRepository.findAllByProductIdOrderBySortOrderAscIdAsc(product.getId());
        Map<Long, ProductVariant> open = stored.stream()
                .filter(variant -> variant.getStatus() != VariantStatus.ARCHIVED)
                .collect(Collectors.toMap(ProductVariant::getId, Function.identity()));

        Map<String, Long> kindOfPicture = new HashMap<>();
        Map<Long, Integer> diameters = new LinkedHashMap<>();
        int position = 0;
        int number = stored.size();
        for (SaveGoodsRequest.Kind kind : kinds) {
            String title = kind.title() == null || kind.title().isBlank() ? product.getName() : kind.title().trim();
            Long kindId = kind.id();
            if (kind.id() == null) {
                String sku = kind.sku();
                if (sku != null && variantRepository.existsBySku(sku)) {
                    throw new ResourceConflictException("SKU \"" + sku + "\" đã có. Dùng Nhập thêm theo SKU để cộng tồn.");
                }
                if (sku == null) {
                    do {
                        number++;
                        sku = "TA-" + product.getId() + "-" + number;
                    } while (variantRepository.existsBySku(sku));
                }
                ProductVariant added = variantRepository.saveAndFlush(new ProductVariant(
                        product.getId(), sku, null, title, kind.price(), kind.compareAtPrice(), null, null,
                        VariantStatus.ACTIVE, position));
                inventoryService.updateInventory(
                        added.getId(), new UpdateInventoryRequest(kind.quantity(), LOW_STOCK_THRESHOLD, false));
                kindId = added.getId();
                if (kind.diameterCm() != null) diameters.put(kindId, kind.diameterCm());
            } else {
                ProductVariant variant = open.remove(kind.id());
                if (variant == null) {
                    throw new ResourceConflictException("Loại \"" + title + "\" vừa bị bỏ ở nơi khác. Tải lại trang rồi sửa.");
                }
                changeLog.priceChanged(variant.getId(), variant.getPrice(), kind.price());
                variant.update(
                        variant.getSku(), variant.getBarcode(), title, kind.price(), kind.compareAtPrice(),
                        variant.getCostPrice(), variant.getCurrency(), VariantStatus.ACTIVE, position);
                variantRepository.save(variant);
                changeStock(variant, kind);
            }
            for (String url : kind.images() == null ? List.<String>of() : kind.images()) {
                Long other = kindOfPicture.put(url, kindId);
                if (other != null && !other.equals(kindId)) {
                    throw new InvalidRequestException("Một ảnh chỉ gắn với một loại. Ảnh chụp chung thì không cần gắn.");
                }
            }
            position++;
        }

        open.values().forEach(ProductVariant::archive);
        variantRepository.saveAll(open.values());
        return new SavedKinds(kindOfPicture, diameters);
    }

    private void changeStock(ProductVariant variant, SaveGoodsRequest.Kind kind) {
        if (kind.quantitySeen() == null) {
            throw new InvalidRequestException("Thiếu số lượng lúc mở trang. Tải lại trang rồi sửa.");
        }
        int difference = kind.quantity() - kind.quantitySeen();
        if (difference == 0) {
            return;
        }
        try {
            inventoryService.adjustByHand(variant.getId(), new AdjustStockRequest(difference));
        } catch (InvalidRequestException ex) {
            throw new ResourceConflictException(
                    "Món này vừa có người đặt nên số lượng đã đổi. Tải lại trang rồi nhập số lượng còn lại.");
        }
    }

    /** Removing a picture only unlinks it. The file stays, because past orders still show it. */
    private void savePictures(Product product, List<String> images, Map<String, Long> kindOfPicture) {
        List<ProductMedia> stored = mediaRepository
                .findAllByProductIdOrderByIsPrimaryDescSortOrderAscIdAsc(product.getId()).stream()
                .filter(media -> media.getMediaType() == MediaType.IMAGE)
                .toList();
        Map<String, ProductMedia> remaining = stored.stream()
                .collect(Collectors.toMap(ProductMedia::getUrl, Function.identity(), (first, second) -> first));

        int position = 0;
        for (String url : new LinkedHashSet<>(images)) {
            ProductMedia media = remaining.remove(url);
            if (media == null) {
                if (!imageStorage.holds(url)) {
                    throw new InvalidRequestException("Có ảnh chưa tải lên xong. Bỏ ảnh đó rồi chọn lại.");
                }
                media = new ProductMedia(
                        product.getId(), kindOfPicture.get(url), url, null, MediaType.IMAGE, position == 0, position);
            } else {
                media.update(
                        kindOfPicture.get(url), url, media.getAltText(), MediaType.IMAGE, position == 0, position);
            }
            mediaRepository.save(media);
            position++;
        }

        Set<String> kept = new HashSet<>(images);
        mediaRepository.deleteAll(stored.stream()
                .filter(media -> !kept.contains(media.getUrl()))
                .toList());
    }

    private GoodsResponse toResponse(Product product) {
        List<ProductVariant> variants = variantRepository
                .findAllByProductIdOrderBySortOrderAscIdAsc(product.getId()).stream()
                .filter(variant -> variant.getStatus() != VariantStatus.ARCHIVED)
                .toList();
        Map<Long, Integer> quantities = inventoryRepository
                .findAllByVariantIdIn(variants.stream().map(ProductVariant::getId).toList()).stream()
                .collect(Collectors.toMap(InventoryItem::getVariantId, InventoryItem::getQuantityOnHand));
        List<ProductMedia> pictures = mediaRepository
                .findAllByProductIdOrderByIsPrimaryDescSortOrderAscIdAsc(product.getId()).stream()
                .filter(media -> media.getMediaType() == MediaType.IMAGE)
                .toList();

        return new GoodsResponse(
                product.getId(), product.getSlug(), product.getName(), product.getCategoryId(), product.getBrandId(),
                product.getShortDescription(), product.getDescription(),
                product.getStatus() == ProductStatus.ACTIVE,
                product.getWeightGrams(), product.getLengthCm(), product.getWidthCm(), product.getHeightCm(),
                pictures.stream().map(ProductMedia::getUrl).distinct().toList(),
                variants.stream()
                        .map(variant -> new GoodsResponse.Kind(
                                variant.getId(), variant.getTitle(), variant.getSku(), variant.getPrice(),
                                oldPrice(variant), quantities.getOrDefault(variant.getId(), 0),
                                pictures.stream()
                                        .filter(media -> variant.getId().equals(media.getVariantId()))
                                        .map(ProductMedia::getUrl).distinct().toList()))
                        .toList(),
                specService.read(product.getId()));
    }

    /** Older rows may hold an old price equal to the price, which the form would refuse to save again. */
    private static BigDecimal oldPrice(ProductVariant variant) {
        BigDecimal old = variant.getCompareAtPrice();
        return old != null && old.compareTo(variant.getPrice()) > 0 ? old : null;
    }
}
