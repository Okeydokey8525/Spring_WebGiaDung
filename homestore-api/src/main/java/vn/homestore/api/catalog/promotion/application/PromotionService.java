package vn.homestore.api.catalog.promotion.application;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.homestore.api.catalog.product.domain.Product;
import vn.homestore.api.catalog.product.infrastructure.ProductRepository;
import vn.homestore.api.catalog.promotion.api.PromotionGoodsResponse;
import vn.homestore.api.catalog.promotion.api.PromotionResponse;
import vn.homestore.api.catalog.promotion.api.PublicPromotionResponse;
import vn.homestore.api.catalog.promotion.api.SavePromotionRequest;
import vn.homestore.api.catalog.promotion.domain.Promotion;
import vn.homestore.api.catalog.promotion.infrastructure.PromotionGoodsRepository;
import vn.homestore.api.catalog.promotion.infrastructure.PromotionRepository;
import vn.homestore.api.catalog.variant.domain.ProductVariant;
import vn.homestore.api.catalog.variant.domain.VariantStatus;
import vn.homestore.api.catalog.variant.infrastructure.ProductVariantRepository;
import vn.homestore.api.common.error.InvalidRequestException;
import vn.homestore.api.common.error.ResourceNotFoundException;
import vn.homestore.api.shop.infrastructure.ShopChangeLog;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

/** Days follow the clock of the machine, like banners. */
@Service
@Transactional(readOnly = true)
public class PromotionService {

    private static final int MAX_SLOW_GOODS = 8;

    private final PromotionRepository promotionRepository;
    private final PromotionGoodsRepository goodsRepository;
    private final ProductVariantRepository variantRepository;
    private final ProductRepository productRepository;
    private final ShopChangeLog changeLog;

    public PromotionService(
            PromotionRepository promotionRepository,
            PromotionGoodsRepository goodsRepository,
            ProductVariantRepository variantRepository,
            ProductRepository productRepository,
            ShopChangeLog changeLog
    ) {
        this.promotionRepository = promotionRepository;
        this.goodsRepository = goodsRepository;
        this.variantRepository = variantRepository;
        this.productRepository = productRepository;
        this.changeLog = changeLog;
    }

    public List<PublicPromotionResponse> running(LocalDate today) {
        return promotionRepository.findRunning(today).stream()
                .map(promotion -> new PublicPromotionResponse(promotion.getName(), promotion.getEndsOn()))
                .toList();
    }

    public List<PromotionResponse> list(LocalDate today) {
        return toResponses(promotionRepository.findAllByOrderByStartsOnDescIdDesc(), today);
    }

    public PromotionResponse get(Long id, LocalDate today) {
        return toResponses(List.of(find(id)), today).get(0);
    }

    public List<PromotionGoodsResponse> goods(Long productId, Long categoryId) {
        if ((productId == null) == (categoryId == null)) {
            throw new InvalidRequestException("Chọn một món hoặc một danh mục.");
        }
        return productId != null
                ? goodsRepository.findByProducts(List.of(productId)) : goodsRepository.findByCategory(categoryId);
    }

    public List<PromotionGoodsResponse> slowGoods(LocalDate today) {
        return goodsRepository.findSlowMoving(today, MAX_SLOW_GOODS);
    }

    @Transactional
    public PromotionResponse create(SavePromotionRequest request, LocalDate today) {
        PromotionResponse created = save(new Promotion(), request, today);
        changeLog.promotionChanged(created.id(), "Thêm đợt giảm giá “" + created.name() + "”");
        return created;
    }

    @Transactional
    public PromotionResponse update(Long id, SavePromotionRequest request, LocalDate today) {
        PromotionResponse updated = save(find(id), request, today);
        changeLog.promotionChanged(id, "Sửa đợt giảm giá “" + updated.name() + "”");
        return updated;
    }

    /** Orders keep the price they were placed at, so nothing else has to change. */
    @Transactional
    public void delete(Long id) {
        Promotion promotion = find(id);
        promotionRepository.delete(promotion);
        changeLog.promotionChanged(id, "Xóa đợt giảm giá “" + promotion.getName() + "”");
    }

    private PromotionResponse save(Promotion promotion, SavePromotionRequest request, LocalDate today) {
        if (request.endsOn().isBefore(request.startsOn())) {
            throw new InvalidRequestException("Ngày kết thúc phải từ ngày bắt đầu trở đi.");
        }
        if (request.endsOn().isBefore(today)) {
            throw new InvalidRequestException("Ngày kết thúc đã qua rồi. Chọn từ hôm nay trở đi.");
        }
        promotion.update(request.name().strip(), request.startsOn(), request.endsOn(), checkedPrices(request));
        return toResponses(List.of(promotionRepository.saveAndFlush(promotion)), today).get(0);
    }

    private Map<Long, BigDecimal> checkedPrices(SavePromotionRequest request) {
        Map<Long, BigDecimal> prices = new LinkedHashMap<>();
        for (SavePromotionRequest.Price price : request.prices()) {
            if (prices.put(price.variantId(), price.price()) != null) {
                throw new InvalidRequestException("Có món bị chọn hai lần. Bỏ bớt một lần.");
            }
        }
        Map<Long, ProductVariant> variants = variantRepository.findAllById(prices.keySet()).stream()
                .filter(variant -> variant.getStatus() != VariantStatus.ARCHIVED)
                .collect(Collectors.toMap(ProductVariant::getId, Function.identity()));
        if (variants.size() < prices.size()) {
            throw new InvalidRequestException("Có món vừa bị gỡ khỏi shop. Tải lại trang rồi chọn lại.");
        }
        prices.forEach((variantId, price) -> {
            ProductVariant variant = variants.get(variantId);
            if (price.compareTo(variant.getPrice()) >= 0) {
                String name = productRepository.findById(variant.getProductId()).map(Product::getName).orElse("món này");
                throw new InvalidRequestException("Giá giảm của “" + name + "” phải thấp hơn giá đang bán.");
            }
        });
        return prices;
    }

    private Promotion find(Long id) {
        return promotionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đợt giảm giá này"));
    }

    private List<PromotionResponse> toResponses(List<Promotion> promotions, LocalDate today) {
        List<PromotionGoodsResponse> goods = goodsRepository.findByPromotions(
                promotions.stream().map(Promotion::getId).toList());
        return promotions.stream().map(promotion -> {
            Map<Long, BigDecimal> prices = promotion.getPrices();
            List<PromotionGoodsResponse> chosen = goods.stream()
                    .filter(item -> item.kinds().stream().anyMatch(kind -> prices.containsKey(kind.variantId())))
                    .toList();
            return new PromotionResponse(promotion.getId(), promotion.getName(), promotion.getStartsOn(),
                    promotion.getEndsOn(), promotion.statusOn(today), chosen, prices);
        }).toList();
    }
}
