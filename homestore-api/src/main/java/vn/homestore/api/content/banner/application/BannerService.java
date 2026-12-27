package vn.homestore.api.content.banner.application;

import org.springframework.data.domain.Limit;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.homestore.api.catalog.category.domain.Category;
import vn.homestore.api.catalog.category.infrastructure.CategoryRepository;
import vn.homestore.api.catalog.media.application.ImageStorage;
import vn.homestore.api.catalog.product.domain.Product;
import vn.homestore.api.catalog.product.domain.ProductStatus;
import vn.homestore.api.catalog.product.infrastructure.ProductRepository;
import vn.homestore.api.common.error.InvalidRequestException;
import vn.homestore.api.common.error.ResourceNotFoundException;
import vn.homestore.api.content.banner.api.BannerResponse;
import vn.homestore.api.content.banner.api.PublicBannerResponse;
import vn.homestore.api.content.banner.api.SaveBannerRequest;
import vn.homestore.api.content.banner.domain.Banner;
import vn.homestore.api.content.banner.domain.BannerPlace;
import vn.homestore.api.content.banner.infrastructure.BannerRepository;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;
import java.util.stream.Collectors;

/** Days follow the clock of the machine, the same clock that stamps new orders. */
@Service
@Transactional(readOnly = true)
public class BannerService {

    /** More large banners than this and customers never see the last ones. The ones that started last win. */
    static final int MAX_MAIN = 5;
    /** One on the left, one on the right. */
    static final int MAX_SIDE = 2;

    private final BannerRepository bannerRepository;
    private final CategoryRepository categoryRepository;
    private final ProductRepository productRepository;
    private final ImageStorage imageStorage;

    public BannerService(
            BannerRepository bannerRepository,
            CategoryRepository categoryRepository,
            ProductRepository productRepository,
            ImageStorage imageStorage
    ) {
        this.bannerRepository = bannerRepository;
        this.categoryRepository = categoryRepository;
        this.productRepository = productRepository;
        this.imageStorage = imageStorage;
    }

    public List<PublicBannerResponse> showing(LocalDate today) {
        List<Banner> banners = new ArrayList<>(
                bannerRepository.findShowing(BannerPlace.MAIN, today, Limit.of(MAX_MAIN)));
        banners.addAll(bannerRepository.findShowing(BannerPlace.SIDE, today, Limit.of(MAX_SIDE)));
        Map<Long, Category> categories = categoriesOf(banners);
        Map<Long, Product> products = productsOf(banners);
        return banners.stream().map(banner -> {
            Category category = categories.get(banner.getCategoryId());
            Product product = products.get(banner.getProductId());
            return new PublicBannerResponse(
                    banner.getId(), banner.getTitle(), banner.getWideImageUrl(), banner.getPhoneImageUrl(),
                    category != null && category.isActive() ? category.getSlug() : null,
                    product != null && product.getStatus() == ProductStatus.ACTIVE ? product.getSlug() : null,
                    banner.isOpensDiscounts(), banner.getPlace(), banner.getEndsOn());
        }).toList();
    }

    public List<BannerResponse> list(LocalDate today) {
        return toResponses(bannerRepository.findAllByOrderByStartsOnDescIdDesc(), today);
    }

    public BannerResponse get(Long id, LocalDate today) {
        return toResponses(List.of(find(id)), today).get(0);
    }

    @Transactional
    public BannerResponse create(SaveBannerRequest request, LocalDate today) {
        return save(new Banner(), request, today);
    }

    @Transactional
    public BannerResponse update(Long id, SaveBannerRequest request, LocalDate today) {
        return save(find(id), request, today);
    }

    /** The pictures stay on disk, like those of products. */
    @Transactional
    public void delete(Long id) {
        bannerRepository.delete(find(id));
    }

    private BannerResponse save(Banner banner, SaveBannerRequest request, LocalDate today) {
        if (request.endsOn() != null && request.endsOn().isBefore(request.startsOn())) {
            throw new InvalidRequestException("Ngày kết thúc phải từ ngày bắt đầu trở đi.");
        }
        if (!imageStorage.holds(request.wideImageUrl()) || !imageStorage.holds(request.phoneImageUrl())) {
            throw new InvalidRequestException("Có ảnh chưa tải lên xong. Chọn lại ảnh đó.");
        }
        boolean opensDiscounts = Boolean.TRUE.equals(request.opensDiscounts());
        if (request.categoryId() != null && request.productId() != null
                || opensDiscounts && (request.categoryId() != null || request.productId() != null)) {
            throw new InvalidRequestException("Banner chỉ mở được một chỗ: một danh mục, một món hoặc hàng giảm giá.");
        }
        if (request.categoryId() != null && !categoryRepository.existsById(request.categoryId())) {
            throw new InvalidRequestException("Danh mục này không còn. Chọn danh mục khác.");
        }
        if (request.productId() != null && !productRepository.existsById(request.productId())) {
            throw new InvalidRequestException("Món này không còn. Chọn món khác.");
        }
        banner.update(
                request.title().strip(), request.wideImageUrl(), request.phoneImageUrl(),
                request.categoryId(), request.productId(), opensDiscounts,
                request.place() == null ? BannerPlace.MAIN : request.place(), request.startsOn(), request.endsOn());
        return toResponses(List.of(bannerRepository.saveAndFlush(banner)), today).get(0);
    }

    private Banner find(Long id) {
        return bannerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy banner này"));
    }

    private List<BannerResponse> toResponses(List<Banner> banners, LocalDate today) {
        Map<Long, Category> categories = categoriesOf(banners);
        Map<Long, Product> products = productsOf(banners);
        return banners.stream().map(banner -> {
            Category category = categories.get(banner.getCategoryId());
            Product product = products.get(banner.getProductId());
            String linkName = category != null ? category.getName() : product != null ? product.getName() : null;
            return new BannerResponse(
                    banner.getId(), banner.getTitle(), banner.getWideImageUrl(), banner.getPhoneImageUrl(),
                    banner.getCategoryId(), banner.getProductId(), banner.isOpensDiscounts(), banner.getPlace(), linkName,
                    banner.getStartsOn(), banner.getEndsOn(), banner.statusOn(today));
        }).toList();
    }

    private Map<Long, Category> categoriesOf(List<Banner> banners) {
        List<Long> ids = banners.stream().map(Banner::getCategoryId).filter(Objects::nonNull).distinct().toList();
        return categoryRepository.findAllById(ids).stream()
                .collect(Collectors.toMap(Category::getId, Function.identity()));
    }

    private Map<Long, Product> productsOf(List<Banner> banners) {
        List<Long> ids = banners.stream().map(Banner::getProductId).filter(Objects::nonNull).distinct().toList();
        return productRepository.findAllById(ids).stream()
                .collect(Collectors.toMap(Product::getId, Function.identity()));
    }
}
