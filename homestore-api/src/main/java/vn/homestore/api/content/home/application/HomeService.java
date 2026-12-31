package vn.homestore.api.content.home.application;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.homestore.api.catalog.category.api.CategoryTreeResponse;
import vn.homestore.api.catalog.category.application.CategoryService;
import vn.homestore.api.catalog.product.api.PublicProductSummaryResponse;
import vn.homestore.api.catalog.product.application.PublicProductService;
import vn.homestore.api.common.error.InvalidRequestException;
import vn.homestore.api.content.home.api.AdminHomeResponse;
import vn.homestore.api.content.home.api.AdminHomeResponse.Mode;
import vn.homestore.api.content.home.api.HomeResponse;
import vn.homestore.api.content.home.api.SaveHomeRequest;
import vn.homestore.api.content.home.domain.HomeSection;
import vn.homestore.api.content.home.infrastructure.HomeRepository;
import vn.homestore.api.content.home.infrastructure.HomeVersions;
import vn.homestore.api.content.home.infrastructure.HomeRepository.Interest;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumSet;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

/** Days follow the clock of the machine, the same clock that stamps new orders. */
@Service
@Transactional(readOnly = true)
public class HomeService {

    static final int BLOCKS = 6;
    /** With fewer goods the row looks empty, so the group stays among the tiles unless the owner pins it. */
    static final int LEAST_GOODS_IN_BLOCK = 3;
    private static final int GOODS_IN_ROW = 10;
    private static final int WEEK = 7;
    private static final int MONTH = 30;

    private final HomeRepository homeRepository;
    private final HomeVersions versions;
    private final CategoryService categoryService;
    private final PublicProductService publicProductService;

    public HomeService(
            HomeRepository homeRepository, CategoryService categoryService, PublicProductService publicProductService,
            HomeVersions versions) {
        this.homeRepository = homeRepository;
        this.versions = versions;
        this.categoryService = categoryService;
        this.publicProductService = publicProductService;
    }

    public HomeResponse show(LocalDate today) {
        List<HomeSection> shown = sections().entrySet().stream()
                .filter(Map.Entry::getValue).map(Map.Entry::getKey).toList();
        List<Long> blocks = shown.contains(HomeSection.GROUPS)
                ? groups(today).stream().filter(AdminHomeResponse.Group::hasBlock)
                        .map(AdminHomeResponse.Group::categoryId).toList()
                : List.of();
        boolean showsBestSellers = shown.contains(HomeSection.BEST_SELLERS);
        return new HomeResponse(shown, blocks,
                showsBestSellers ? bestSellers(today, 1) : List.of(),
                showsBestSellers ? bestSellers(today, WEEK) : List.of(),
                showsBestSellers ? bestSellers(today, MONTH) : List.of());
    }

    public AdminHomeResponse edit(LocalDate today) {
        return new AdminHomeResponse(
                sections().entrySet().stream()
                        .map(section -> new AdminHomeResponse.Section(section.getKey(), section.getValue())).toList(),
                groups(today),
                homeRepository.bestSellerMinimum(),
                homeRepository.bestSellers(today, 1).size(),
                homeRepository.bestSellers(today, WEEK).size(),
                homeRepository.bestSellers(today, MONTH).size());
    }

    @Transactional
    public AdminHomeResponse save(SaveHomeRequest request, LocalDate today) {
        validate(request);
        versions.lockPublication();
        SaveHomeRequest before = currentSettings();
        if (!before.equals(request)) {
            versions.record(before);
            homeRepository.save(
                    request.sections().stream().map(section -> Map.entry(section.key(), section.shown())).toList(),
                    request.pinnedCategoryIds(), request.hiddenCategoryIds(), request.bestSellerMinimum());
        }
        return edit(today);
    }

    private SaveHomeRequest currentSettings() {
        List<SaveHomeRequest.Section> order = sections().entrySet().stream()
                .map(section -> new SaveHomeRequest.Section(section.getKey(), section.getValue())).toList();
        Map<Long, Integer> groups = homeRepository.groups();
        Set<Long> known = categoryService.getPublicCategoryTree().stream().map(CategoryTreeResponse::id)
                .collect(Collectors.toSet());
        List<Long> pinned = groups.entrySet().stream().filter(entry -> entry.getValue() != null && known.contains(entry.getKey()))
                .sorted(Map.Entry.comparingByValue()).map(Map.Entry::getKey).toList();
        List<Long> hidden = groups.entrySet().stream().filter(entry -> entry.getValue() == null && known.contains(entry.getKey()))
                .map(Map.Entry::getKey).sorted().toList();
        return new SaveHomeRequest(order, pinned, hidden, homeRepository.bestSellerMinimum());
    }

    public void validate(SaveHomeRequest request) {
        Set<HomeSection> keys = request.sections().stream().map(SaveHomeRequest.Section::key).collect(Collectors.toSet());
        if (request.sections().size() != keys.size() || !keys.equals(EnumSet.allOf(HomeSection.class))) {
            throw new InvalidRequestException("Danh sách các phần không đủ. Tải lại trang rồi sửa lại.");
        }
        List<Long> chosen = new ArrayList<>(request.pinnedCategoryIds());
        chosen.addAll(request.hiddenCategoryIds());
        Set<Long> known = categoryService.getPublicCategoryTree().stream()
                .map(CategoryTreeResponse::id).collect(Collectors.toSet());
        if (new HashSet<>(chosen).size() != chosen.size() || !known.containsAll(chosen)) {
            throw new InvalidRequestException("Có nhóm hàng vừa bị đổi hoặc xóa. Tải lại trang rồi sửa lại.");
        }
        if (request.pinnedCategoryIds().size() > BLOCKS) {
            throw new InvalidRequestException("Chỉ ghim được nhiều nhất " + BLOCKS + " nhóm.");
        }
    }

    /** A section added in a later version has no row yet and is shown at the end. */
    private Map<HomeSection, Boolean> sections() {
        Map<HomeSection, Boolean> sections = homeRepository.sections();
        for (HomeSection section : HomeSection.values()) {
            sections.putIfAbsent(section, true);
        }
        return sections;
    }

    private List<AdminHomeResponse.Group> groups(LocalDate today) {
        Map<Long, Integer> chosen = homeRepository.groups();
        Map<Long, Interest> interest = homeRepository.interest(today, MONTH);
        // The sort is stable: groups nobody bought from or viewed keep the order the owner gave the categories.
        List<CategoryTreeResponse> ordered = categoryService.getPublicCategoryTree().stream()
                .sorted(Comparator
                        .comparing((CategoryTreeResponse category) -> modeOf(category.id(), chosen) == Mode.HIDDEN)
                        .thenComparing(category -> chosen.get(category.id()), Comparator.nullsLast(Comparator.naturalOrder()))
                        .thenComparing(category -> -interest.getOrDefault(category.id(), Interest.NONE).score()))
                .toList();
        List<AdminHomeResponse.Group> groups = new ArrayList<>();
        int blocks = 0;
        for (CategoryTreeResponse category : ordered) {
            Mode mode = modeOf(category.id(), chosen);
            boolean hasBlock = blocks < BLOCKS && mode != Mode.HIDDEN
                    && category.productCount() >= (mode == Mode.PINNED ? 1 : LEAST_GOODS_IN_BLOCK);
            if (hasBlock) {
                blocks++;
            }
            Interest own = interest.getOrDefault(category.id(), Interest.NONE);
            groups.add(new AdminHomeResponse.Group(category.id(), category.name(), category.productCount(),
                    mode, own.bought(), own.viewed(), hasBlock));
        }
        return groups;
    }

    private static Mode modeOf(Long categoryId, Map<Long, Integer> chosen) {
        if (!chosen.containsKey(categoryId)) {
            return Mode.AUTO;
        }
        return chosen.get(categoryId) == null ? Mode.HIDDEN : Mode.PINNED;
    }

    private List<PublicProductSummaryResponse> bestSellers(LocalDate today, int days) {
        List<Long> ids = homeRepository.bestSellers(today, days);
        return ids.size() < homeRepository.bestSellerMinimum() ? List.of()
                : publicProductService.listProducts(ids.stream().limit(GOODS_IN_ROW).toList());
    }
}
