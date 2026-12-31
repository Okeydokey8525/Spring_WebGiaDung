package vn.homestore.api.catalog.goods.application;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.homestore.api.catalog.attribute.domain.Attribute;
import vn.homestore.api.catalog.attribute.domain.AttributeValue;
import vn.homestore.api.catalog.attribute.infrastructure.AttributeRepository;
import vn.homestore.api.catalog.attribute.infrastructure.AttributeValueRepository;
import vn.homestore.api.catalog.category.domain.Category;
import vn.homestore.api.catalog.category.infrastructure.CategoryRepository;
import vn.homestore.api.catalog.goods.api.CategorySpecs;
import vn.homestore.api.catalog.goods.api.GoodsSpec;
import vn.homestore.api.catalog.goods.api.SpecSuggestion;
import vn.homestore.api.catalog.goods.infrastructure.SpecRepository;
import vn.homestore.api.catalog.productattribute.domain.ProductAttribute;
import vn.homestore.api.catalog.productattribute.domain.ProductAttributeValue;
import vn.homestore.api.catalog.productattribute.infrastructure.ProductAttributeRepository;
import vn.homestore.api.catalog.productattribute.infrastructure.ProductAttributeValueRepository;
import vn.homestore.api.catalog.variant.infrastructure.VariantAttributeValueRepository;
import vn.homestore.api.catalog.variant.domain.VariantAttributeValue;
import vn.homestore.api.common.error.InvalidRequestException;
import vn.homestore.api.common.error.ResourceNotFoundException;
import vn.homestore.api.common.text.SlugNormalizer;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.function.Predicate;
import java.util.stream.Collectors;

/**
 * Specs the owner types as plain text ("Chất liệu: Gang"), kept in the shared attribute tables so that search and
 * "similar goods" can compare them.
 */
@Service
@Transactional
public class SpecService {

    private static final int MAX_SUGGESTED = 6;
    private static final int MAX_VALUES = 8;
    private static final int MAX_SLUG = 150;

    private final SpecRepository specRepository;
    private final CategoryRepository categoryRepository;
    private final AttributeRepository attributeRepository;
    private final AttributeValueRepository valueRepository;
    private final ProductAttributeRepository productAttributeRepository;
    private final ProductAttributeValueRepository productValueRepository;
    private final VariantAttributeValueRepository variantValueRepository;

    public SpecService(
            SpecRepository specRepository,
            CategoryRepository categoryRepository,
            AttributeRepository attributeRepository,
            AttributeValueRepository valueRepository,
            ProductAttributeRepository productAttributeRepository,
            ProductAttributeValueRepository productValueRepository,
            VariantAttributeValueRepository variantValueRepository
    ) {
        this.specRepository = specRepository;
        this.categoryRepository = categoryRepository;
        this.attributeRepository = attributeRepository;
        this.valueRepository = valueRepository;
        this.productAttributeRepository = productAttributeRepository;
        this.productValueRepository = productValueRepository;
        this.variantValueRepository = variantValueRepository;
    }

    @Transactional(readOnly = true)
    public CategorySpecs ofCategory(Long categoryId) {
        findCategory(categoryId);
        return new CategorySpecs(specRepository.namesOfCategory(categoryId));
    }

    public CategorySpecs saveForCategory(Long categoryId, List<String> names) {
        findCategory(categoryId);
        Set<Long> attributeIds = new LinkedHashSet<>();
        for (String name : names) {
            attributeIds.add(attributeNamed(tidy(name)).getId());
        }
        specRepository.replaceForCategory(categoryId, List.copyOf(attributeIds));
        return new CategorySpecs(specRepository.namesOfCategory(categoryId));
    }

    @Transactional(readOnly = true)
    public List<SpecSuggestion> suggest(Long categoryId) {
        Category category = findCategory(categoryId);
        List<String> chosen = specRepository.namesOfCategory(categoryId);
        if (chosen.isEmpty() && category.getParentId() != null) {
            chosen = specRepository.namesOfCategory(category.getParentId());
        }
        Set<String> names = new LinkedHashSet<>(chosen);
        names.addAll(specRepository.namesOnSimilarGoods(categoryId, MAX_SUGGESTED));

        List<String> shown = names.stream().limit(MAX_SUGGESTED).toList();
        Map<String, List<String>> values = specRepository.commonValues(categoryId, shown, MAX_VALUES);
        return shown.stream().map(name -> new SpecSuggestion(name, values.getOrDefault(name, List.of()))).toList();
    }

    /** Attributes that tell kinds apart are left out: they belong to the kinds, not to the spec table of the form. */
    List<GoodsSpec> read(Long productId) {
        List<ProductAttribute> assigned = productAttributeRepository
                .findAllByProductIdOrderBySortOrderAscAttributeIdAsc(productId).stream()
                .filter(Predicate.not(this::tellsKindsApart))
                .toList();
        if (assigned.isEmpty()) {
            return List.of();
        }
        Map<Long, String> names = attributeRepository
                .findAllById(assigned.stream().map(ProductAttribute::getAttributeId).toList()).stream()
                .collect(Collectors.toMap(Attribute::getId, Attribute::getName));
        Map<Long, String> texts = texts(assigned);
        return assigned.stream()
                .filter(attribute -> texts.containsKey(attribute.getId()))
                .map(attribute -> new GoodsSpec(names.get(attribute.getAttributeId()), texts.get(attribute.getId())))
                .toList();
    }

    void save(Long productId, List<GoodsSpec> specs) {
        List<ProductAttribute> stored = productAttributeRepository
                .findAllByProductIdOrderBySortOrderAscAttributeIdAsc(productId);
        Map<Long, String> texts = texts(stored);
        Map<Long, ProductAttribute> remaining = stored.stream()
                .collect(Collectors.toMap(ProductAttribute::getAttributeId, Function.identity(),
                        (first, second) -> first, LinkedHashMap::new));

        Set<Long> saved = new LinkedHashSet<>();
        for (GoodsSpec spec : specs) {
            Attribute attribute = attributeNamed(tidy(spec.name()));
            if (!saved.add(attribute.getId())) {
                throw new InvalidRequestException("Thông số \"" + attribute.getName() + "\" ghi hai lần. Bỏ bớt một dòng.");
            }
            ProductAttribute line = remaining.remove(attribute.getId());
            if (line == null) {
                line = new ProductAttribute(productId, attribute.getId(), saved.size() - 1);
            } else if (tellsKindsApart(line)) {
                throw new InvalidRequestException(
                        "\"" + attribute.getName() + "\" đang dùng để chia loại. Sửa ở phần Các loại.");
            }
            line.setSortOrder(saved.size() - 1);
            line = productAttributeRepository.saveAndFlush(line);
            String text = tidy(spec.value());
            List<String> values = "dung-bep".equals(attribute.getSlug())
                    ? Arrays.stream(text.split("[,;|]")).map(String::strip).filter(value -> !value.isEmpty()).distinct().toList()
                    : List.of(text);
            write(line, texts.get(line.getId()), values);
        }

        List<ProductAttribute> removed = remaining.values().stream()
                .filter(Predicate.not(this::tellsKindsApart))
                .toList();
        productValueRepository.deleteAllInBatch(valuesOf(removed));
        productAttributeRepository.deleteAllInBatch(removed);
    }

    private void write(ProductAttribute line, String current, List<String> values) {
        if (values.isEmpty()) throw new InvalidRequestException("Thông số phải có chữ.");
        if (String.join(", ", values).equals(current)
                && valuesOf(List.of(line)).size() == values.size()) {
            return;
        }
        productValueRepository.deleteAllInBatch(valuesOf(List.of(line)));
        Set<Long> ids = new LinkedHashSet<>();
        for (String value : values) ids.add(valueOf(line.getAttributeId(), value));
        int position = 0;
        for (Long id : ids) productValueRepository.save(new ProductAttributeValue(line.getId(), id, position++));
    }

    void assignDiameters(Long productId, Map<Long, Integer> diameters) {
        if (diameters.isEmpty()) return;
        Attribute diameter = attributeNamed("Đường kính");
        ProductAttribute line = productAttributeRepository.findAllByProductIdOrderBySortOrderAscAttributeIdAsc(productId)
                .stream().filter(spec -> diameter.getId().equals(spec.getAttributeId())).findFirst()
                .orElseGet(() -> productAttributeRepository.saveAndFlush(new ProductAttribute(productId, diameter.getId(), 1)));
        Set<Long> values = valuesOf(List.of(line)).stream()
                .map(ProductAttributeValue::getAttributeValueId).collect(Collectors.toCollection(LinkedHashSet::new));
        for (var entry : diameters.entrySet()) {
            Long id = valueOf(diameter.getId(), entry.getValue() + " cm");
            if (values.add(id)) {
                productValueRepository.save(new ProductAttributeValue(line.getId(), id, values.size() - 1));
            }
            variantValueRepository.save(new VariantAttributeValue(entry.getKey(), line.getId(), id));
        }
    }

    private boolean tellsKindsApart(ProductAttribute line) {
        return variantValueRepository.existsByProductAttributeId(line.getId());
    }

    private List<ProductAttributeValue> valuesOf(List<ProductAttribute> lines) {
        return lines.isEmpty() ? List.of() : productValueRepository
                .findAllByProductAttributeIdInOrderBySortOrderAscAttributeValueIdAsc(
                        lines.stream().map(ProductAttribute::getId).toList());
    }

    /** The text of each line that has one. Older goods may hold several values on a line. */
    private Map<Long, String> texts(List<ProductAttribute> lines) {
        List<ProductAttributeValue> values = valuesOf(lines);
        Map<Long, String> words = valueRepository
                .findAllById(values.stream().map(ProductAttributeValue::getAttributeValueId).distinct().toList()).stream()
                .collect(Collectors.toMap(AttributeValue::getId, AttributeValue::getValue));
        return values.stream().collect(Collectors.groupingBy(
                ProductAttributeValue::getProductAttributeId,
                Collectors.mapping(value -> words.get(value.getAttributeValueId()), Collectors.joining(", "))));
    }

    /** Matched by name, not by slug: "Màu" and "Mẫu" have the same slug but are different things. */
    private Attribute attributeNamed(String name) {
        return attributeRepository.findByName(name).orElseGet(() -> attributeRepository.saveAndFlush(
                new Attribute(name, freeSlug(name, attributeRepository::existsBySlug), null, 0, true)));
    }

    private Long valueOf(Long attributeId, String text) {
        return valueRepository.findByAttributeIdAndValue(attributeId, text)
                .orElseGet(() -> valueRepository.saveAndFlush(new AttributeValue(
                        attributeId, text,
                        freeSlug(text, slug -> valueRepository.existsByAttributeIdAndSlug(attributeId, slug)), 0, true)))
                .getId();
    }

    private static String freeSlug(String text, Predicate<String> isTaken) {
        String base = SlugNormalizer.normalize(text);
        base = base.isEmpty() ? "thong-so" : base.substring(0, Math.min(base.length(), MAX_SLUG));
        String slug = base;
        for (int number = 2; isTaken.test(slug); number++) {
            slug = base + "-" + number;
        }
        return slug;
    }

    private static String tidy(String text) {
        String tidied = text.strip().replaceAll("\\s+", " ").replaceAll("\\s*:$", "");
        if (tidied.isEmpty()) {
            throw new InvalidRequestException("Thông số phải có chữ.");
        }
        return tidied;
    }

    private Category findCategory(Long id) {
        return categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy danh mục này."));
    }
}
