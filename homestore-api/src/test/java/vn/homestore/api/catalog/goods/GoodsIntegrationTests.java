package vn.homestore.api.catalog.goods;

import com.jayway.jsonpath.JsonPath;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.test.context.support.WithAnonymousUser;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;
import vn.homestore.api.catalog.category.domain.Category;
import vn.homestore.api.catalog.category.infrastructure.CategoryRepository;
import vn.homestore.api.common.web.RequestCorrelationFilter;
import vn.homestore.api.inventory.api.AdjustStockRequest;
import vn.homestore.api.inventory.application.InventoryService;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@Transactional
@WithMockUser(roles = "ADMIN")
class GoodsIntegrationTests {

    @Autowired private WebApplicationContext context;
    @Autowired private RequestCorrelationFilter correlationFilter;
    @Autowired private CategoryRepository categoryRepository;
    @Autowired private InventoryService inventoryService;
    @Autowired private EntityManager entityManager;
    @org.springframework.beans.factory.annotation.Value("${homestore.media.directory}") private java.nio.file.Path mediaDirectory;

    private final ObjectMapper json = JsonMapper.builder().build();
    private MockMvc mockMvc;
    private Long categoryId;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context).addFilters(correlationFilter).apply(springSecurity()).build();
        categoryId = categoryRepository.saveAndFlush(new Category("Vào bếp", "g-vao-bep")).getId();
    }

    @Test
    void shouldPostGoodsFromNamePriceQuantityAndPhoto() throws Exception {
        String photo = upload(picture(1600, 800, "jpg"));
        Map<String, Object> form = form("Thớt gỗ nghiến", kind(null, null, 120_000, 7));
        form.put("images", List.of(photo));
        form.put("weightGrams", 1500);

        create(form).andExpect(status().isCreated())
                .andExpect(jsonPath("$.slug").value("thot-go-nghien"))
                .andExpect(jsonPath("$.kinds", hasSize(1)))
                .andExpect(jsonPath("$.kinds[0].quantity").value(7))
                .andExpect(jsonPath("$.kinds[0].sku", containsString("TA-")));

        entityManager.flush();
        entityManager.clear();
        mockMvc.perform(get("/api/v1/products/thot-go-nghien")).andExpect(status().isOk())
                .andExpect(jsonPath("$.media[0].url").value(photo))
                .andExpect(jsonPath("$.media[0].isPrimary").value(true))
                .andExpect(jsonPath("$.variants[0].price").value(120_000))
                .andExpect(jsonPath("$.weightGrams").value(1500))
                .andExpect(jsonPath("$.inStock").value(true));
    }

    @Test
    void shouldNotPostTheSameGoodsTwice() throws Exception {
        create(form("Chảo chống dính", kind(null, null, 90_000, 3))).andExpect(status().isCreated());

        create(form("  chảo chống dính ", kind(null, null, 90_000, 3))).andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail", containsString("Shop đã có món")));
    }

    @Test
    void shouldExplainWhatIsMissing() throws Exception {
        Map<String, Object> form = form(" ", kind(null, null, 0, -1));
        form.put("categoryId", null);

        create(form).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.name").value("Nhập tên món."))
                .andExpect(jsonPath("$.errors.categoryId").value("Chọn danh mục cho món này."))
                .andExpect(jsonPath("$.errors['kinds[0].price']").value("Giá bán phải lớn hơn 0."))
                .andExpect(jsonPath("$.errors['kinds[0].quantity']").value("Số lượng không được âm."));
    }

    @Test
    void shouldRefuseUnclearKindsAndOldPrices() throws Exception {
        create(form("Chậu", kind(null, "Lớn", 30_000, 1), kind(null, " lớn ", 20_000, 1)))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.detail", containsString("trùng tên")));
        create(form("Chậu", kind(null, "Lớn", 30_000, 1), kind(null, "", 20_000, 1)))
                .andExpect(status().isBadRequest());

        Map<String, Object> kind = kind(null, null, 30_000, 1);
        kind.put("compareAtPrice", 30_000);
        create(form("Chậu", kind)).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail", containsString("Giá cũ phải cao hơn")));
    }

    @Test
    void shouldAddChangeAndRemoveKindsKeepingTheAddress() throws Exception {
        String created = body(create(form("Chậu nhựa", kind(null, "Lớn", 50_000, 4), kind(null, "Nhỏ", 30_000, 6))));
        int large = JsonPath.read(created, "$.kinds[0].id");

        Map<String, Object> kept = kind(large, "Lớn", 55_000, 4);
        kept.put("quantitySeen", 4);
        update(id(created), form("Chậu nhựa dày", kept, kind(null, "Vừa", 40_000, 2))).andExpect(status().isOk())
                .andExpect(jsonPath("$.slug").value("chau-nhua"))
                .andExpect(jsonPath("$.name").value("Chậu nhựa dày"))
                .andExpect(jsonPath("$.kinds[*].title", contains("Lớn", "Vừa")))
                .andExpect(jsonPath("$.kinds[0].price").value(55_000));
    }

    @Test
    void shouldNotUndoAnOrderPlacedWhileTheFormWasOpen() throws Exception {
        String created = body(create(form("Nồi inox", kind(null, null, 200_000, 10))));
        int kindId = JsonPath.read(created, "$.kinds[0].id");
        inventoryService.adjustStock((long) kindId, new AdjustStockRequest(-3));

        Map<String, Object> restocked = kind(kindId, null, 200_000, 15);
        restocked.put("quantitySeen", 10);
        update(id(created), form("Nồi inox", restocked)).andExpect(status().isOk())
                .andExpect(jsonPath("$.kinds[0].quantity").value(12));

        Map<String, Object> tooFew = kind(kindId, null, 200_000, 0);
        tooFew.put("quantitySeen", 15);
        update(id(created), form("Nồi inox", tooFew)).andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail", containsString("vừa có người đặt")));
    }

    @Test
    void shouldReorderAndRemovePictures() throws Exception {
        String first = upload(picture(300, 300, "jpg"));
        String second = upload(picture(300, 300, "png"));
        Map<String, Object> form = form("Bát sứ", kind(null, null, 20_000, 5));
        form.put("images", List.of(first, second));
        String created = body(create(form));
        Map<String, Object> kind = kind(JsonPath.read(created, "$.kinds[0].id"), null, 20_000, 5);
        kind.put("quantitySeen", 5);

        form = form("Bát sứ", kind);
        form.put("images", List.of(second, first));
        update(id(created), form).andExpect(jsonPath("$.images", contains(second, first)));

        form.put("images", List.of(first));
        update(id(created), form).andExpect(jsonPath("$.images", contains(first)));

        form.put("images", List.of("https://example.com/x.jpg"));
        update(id(created), form).andExpect(status().isBadRequest());
    }

    @Test
    void shouldShowThePictureOfTheChosenKind() throws Exception {
        String shared = upload(picture(300, 300, "jpg"));
        String red = upload(picture(301, 300, "jpg"));
        Map<String, Object> redKind = kind(null, "Đỏ", 45_000, 5);
        redKind.put("images", List.of(red));
        Map<String, Object> form = form("Hũ gạo", redKind, kind(null, "Vàng", 45_000, 5));
        form.put("images", List.of(shared, red));

        String created = body(create(form).andExpect(status().isCreated())
                .andExpect(jsonPath("$.kinds[0].images", contains(red)))
                .andExpect(jsonPath("$.kinds[1].images").isEmpty()));
        int redId = JsonPath.read(created, "$.kinds[0].id");
        publicDetail("hu-gao")
                .andExpect(jsonPath("$.media[0].variantId").isEmpty())
                .andExpect(jsonPath("$.media[1].variantId").value(redId));

        Map<String, Object> yellow = kind(JsonPath.read(created, "$.kinds[1].id"), "Vàng", 45_000, 5);
        yellow.put("quantitySeen", 5);
        form = form("Hũ gạo", yellow);
        form.put("images", List.of(shared, red));
        update(id(created), form).andExpect(status().isOk());
        publicDetail("hu-gao").andExpect(jsonPath("$.media[1].variantId").isEmpty());

        redKind.put("id", null);
        Map<String, Object> same = kind(null, "Xanh", 45_000, 5);
        same.put("images", List.of(red));
        form = form("Hũ muối", redKind, same);
        form.put("images", List.of(red));
        create(form).andExpect(status().isBadRequest()).andExpect(jsonPath("$.detail", containsString("một loại")));
    }

    @Test
    void shouldKeepSpecsInTheOrderTheyWereTyped() throws Exception {
        Map<String, Object> form = form("Chảo gang", kind(null, null, 45_000, 5));
        form.put("specs", List.of(spec("Qz màu:", "Đen"), spec("Qz mẫu", " Có  hai tay cầm "), spec("Qz cỡ", "30×40 cm")));
        String created = body(create(form).andExpect(status().isCreated()));
        publicDetail("chao-gang")
                .andExpect(jsonPath("$.attributes[*].name", contains("Qz màu", "Qz mẫu", "Qz cỡ")))
                .andExpect(jsonPath("$.attributes[1].values[0].value").value("Có hai tay cầm"));

        Map<String, Object> kind = kind(JsonPath.read(created, "$.kinds[0].id"), null, 45_000, 5);
        kind.put("quantitySeen", 5);
        form = form("Chảo gang", kind);
        form.put("specs", List.of(spec("Qz cỡ", "30-40 cm"), spec("Qz màu", "Đen")));
        update(id(created), form).andExpect(status().isOk())
                .andExpect(jsonPath("$.specs[*].name", contains("Qz cỡ", "Qz màu")))
                .andExpect(jsonPath("$.specs[*].value", contains("30-40 cm", "Đen")));

        form.remove("specs");
        update(id(created), form).andExpect(jsonPath("$.specs", hasSize(2)));
        form.put("specs", List.of(spec("Qz cỡ", "1"), spec("Qz cỡ ", "2")));
        update(id(created), form).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail", containsString("hai lần")));
        form.put("specs", List.of());
        update(id(created), form).andExpect(jsonPath("$.specs").isEmpty());
    }

    @Test
    void shouldSuggestSpecsFromTheParentCategoryAndFromSimilarGoods() throws Exception {
        Category pans = new Category("Chảo", "g-chao");
        pans.setParentId(categoryId);
        Long panId = categoryRepository.saveAndFlush(pans).getId();
        saveCategorySpecs(categoryId, "Qz chất liệu", "Qz bếp dùng được").andExpect(status().isOk());

        categoryId = panId;
        Map<String, Object> form = form("Chảo gang", kind(null, null, 45_000, 5));
        form.put("specs", List.of(spec("Qz chất liệu", "Gang"), spec("Qz đường kính", "34 cm")));
        create(form).andExpect(status().isCreated());
        entityManager.flush();

        suggestSpecs(panId)
                .andExpect(jsonPath("$[*].name", contains("Qz chất liệu", "Qz bếp dùng được", "Qz đường kính")))
                .andExpect(jsonPath("$[0].values", contains("Gang")))
                .andExpect(jsonPath("$[1].values").isEmpty());

        saveCategorySpecs(panId, "Qz nặng").andExpect(jsonPath("$.names", contains("Qz nặng")));
        suggestSpecs(panId).andExpect(jsonPath("$[0].name").value("Qz nặng"));
        saveCategorySpecs(panId, "1", "2", "3", "4", "5", "6", "7").andExpect(status().isBadRequest());
        saveCategorySpecs(0L, "Qz nặng").andExpect(status().isNotFound());
    }

    @Test
    void shouldOfferValuesFromTheSameCategoryBeforeMoreCommonOnesElsewhere() throws Exception {
        long towelId = categoryId;
        categoryId = categoryRepository.saveAndFlush(new Category("Dao kéo", "g-dao-keo")).getId();
        for (String name : List.of("Kéo to", "Kéo nhỏ")) {
            Map<String, Object> scissors = form(name, kind(null, null, 30_000, 5));
            scissors.put("specs", List.of(spec("Qz chất liệu", "Inox")));
            create(scissors).andExpect(status().isCreated());
        }
        categoryId = towelId;
        Map<String, Object> towel = form("Khăn mặt", kind(null, null, 10_000, 5));
        towel.put("specs", List.of(spec("Qz chất liệu", "Sợi bông")));
        create(towel).andExpect(status().isCreated());
        entityManager.flush();

        suggestSpecs(towelId).andExpect(jsonPath("$[0].values", contains("Sợi bông", "Inox")));
    }

    @Test
    void shouldRefuseADescriptionWithAPictureTheShopDoesNotHave() throws Exception {
        Map<String, Object> form = form("Khăn mặt", kind(null, null, 10_000, 5));
        form.put("description", "Khăn mềm.\n\n![](/media/" + "0".repeat(32) + "-1200.jpg)");
        create(form).andExpect(status().isBadRequest()).andExpect(jsonPath("$.detail", containsString("chưa tải lên")));

        form.put("description", "Khăn mềm.\n\n![Góc khăn](" + upload(picture(300, 200, "jpg")) + ")");
        create(form).andExpect(status().isCreated());
    }

    @Test
    void shouldHideGoodsFromCustomersAndShowThemAgain() throws Exception {
        String created = body(create(form("Đèn ngủ", kind(null, null, 80_000, 5))));

        setOnSale(id(created), false).andExpect(jsonPath("$.onSale").value(false));
        mockMvc.perform(get("/api/v1/products/den-ngu")).andExpect(status().isNotFound());

        setOnSale(id(created), true).andExpect(jsonPath("$.onSale").value(true));
        mockMvc.perform(get("/api/v1/products/den-ngu")).andExpect(status().isOk());
    }

    @Test
    void shouldListGoodsByTabAndSearchWithoutAccents() throws Exception {
        create(form("Qzđệm còn nhiều", kind(null, null, 10_000, 50)));
        create(form("Qzđệm sắp hết", kind(null, "Đỏ", 10_000, 50), kind(null, "Xanh", 12_000, 2)));
        create(form("Qzđệm hết", kind(null, null, 10_000, 0)));
        Map<String, Object> hidden = form("Qzđệm ẩn", kind(null, null, 10_000, 50));
        hidden.put("onSale", false);
        create(hidden);

        list("all").andExpect(jsonPath("$.total").value(4))
                .andExpect(jsonPath("$.items[*].name", contains("Qzđệm ẩn", "Qzđệm hết", "Qzđệm sắp hết", "Qzđệm còn nhiều")))
                .andExpect(jsonPath("$.items[2].minPrice").value(10_000))
                .andExpect(jsonPath("$.items[2].maxPrice").value(12_000))
                .andExpect(jsonPath("$.items[2].quantity").value(52))
                .andExpect(jsonPath("$.counts.selling").value(3));
        list("low").andExpect(jsonPath("$.items[*].name", contains("Qzđệm sắp hết"))).andExpect(jsonPath("$.total").value(1));
        list("out").andExpect(jsonPath("$.items[*].name", contains("Qzđệm hết")));
        list("hidden").andExpect(jsonPath("$.items[*].name", contains("Qzđệm ẩn")));
        mockMvc.perform(get("/api/v1/admin/goods").param("q", "%_[")).andExpect(status().isOk());
    }

    @Test
    void shouldSuggestTheCategoryFromTheFirstMeaningfulWord() throws Exception {
        create(form("Qzthớt gỗ nghiến", kind(null, null, 10_000, 5)));
        entityManager.flush();

        for (String name : List.of("Qzthớt nhựa", "Bộ 3 qzthớt tre")) {
            mockMvc.perform(get("/api/v1/admin/goods/category-suggestion").param("name", name))
                    .andExpect(jsonPath("$.categoryId").value(categoryId));
        }
        for (String name : List.of("Qzghế gỗ nghiến", "  ", "%")) {
            mockMvc.perform(get("/api/v1/admin/goods/category-suggestion").param("name", name))
                    .andExpect(status().isOk()).andExpect(jsonPath("$.categoryId").doesNotExist());
        }
    }

    @Test
    void shouldStoreThreeSizesWithoutEnlarging() throws Exception {
        String url = upload(picture(1600, 800, "jpg"));

        assertThat(size(url)).containsExactly(1200, 600);
        assertThat(size(url.replace("-1200.", "-600."))).containsExactly(600, 300);
        assertThat(size(url.replace("-1200.", "-200."))).containsExactly(200, 100);
        assertThat(size(upload(picture(150, 90, "png")))).containsExactly(150, 90);
    }

    @Test
    void shouldStoreWebpAndKeepOneJpegForSharing() throws Exception {
        String url = upload(picture(1600, 800, "jpg"));

        assertThat(url).endsWith("-1200.webp");
        assertThat(size(url.replace(".webp", ".jpg"))).containsExactly(1200, 600);
        mockMvc.perform(get(url.replace("/media/", "/api/v1/images/").replace("-1200.webp", "-600.jpg")))
                .andExpect(status().isNotFound());
    }

    @Test
    void shouldServeOldJpegPicturesAsWebp() throws Exception {
        String key = java.util.UUID.randomUUID().toString().replace("-", "");
        java.nio.file.Files.createDirectories(mediaDirectory);
        for (int size : new int[]{1200, 600, 200}) {
            java.nio.file.Files.write(mediaDirectory.resolve(key + "-" + size + ".jpg"), picture(size, size / 2, "jpg"));
        }

        assertThat(size("/media/" + key + "-600.webp")).containsExactly(600, 300);
        assertThat(size("/media/" + key + "-600.jpg")).containsExactly(600, 300);
        assertThat(java.nio.file.Files.exists(mediaDirectory.resolve(key + "-600.webp"))).isTrue();

        // An article or product saved before WebP still names the JPEG file.
        Map<String, Object> form = form("Khăn qz", kind(null, null, 20_000, 3));
        form.put("images", List.of("/media/" + key + "-1200.jpg"));
        form.put("description", "Khăn.\n\n![](/media/" + key + "-1200.jpg)");
        create(form).andExpect(status().isCreated());
    }

    @Test
    void shouldRefuseFilesThatAreNotPhotos() throws Exception {
        byte[] svg = "<svg xmlns='http://www.w3.org/2000/svg'><script>alert(1)</script></svg>".getBytes();
        for (byte[] bytes : List.of(svg, new byte[0], picture(50, 50, "gif"))) {
            mockMvc.perform(multipart("/api/v1/admin/images")
                            .file(new MockMultipartFile("file", "anh.jpg", "image/jpeg", bytes)).with(csrf()))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.detail", containsString("JPG hoặc PNG")));
        }
    }

    @Test
    void shouldNotServeAnythingElseFromTheDisk() throws Exception {
        for (String name : List.of("..%2F..%2Fpom.xml", "application.yaml", "0".repeat(32) + "-1200.jpg")) {
            int status = mockMvc.perform(get(java.net.URI.create("/api/v1/images/" + name))).andReturn().getResponse().getStatus();
            assertThat(status).as(name).isBetween(400, 499);
        }
    }

    @Test
    @WithAnonymousUser
    void shouldKeepOwnerScreensPrivate() throws Exception {
        mockMvc.perform(get("/api/v1/admin/goods")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/v1/admin/categories/1/spec-suggestions")).andExpect(status().isUnauthorized());
        saveCategorySpecs(1L, "Qz").andExpect(status().isUnauthorized());
        mockMvc.perform(multipart("/api/v1/admin/images")
                .file(new MockMultipartFile("file", picture(50, 50, "jpg"))).with(csrf())).andExpect(status().isUnauthorized());
    }

    private Map<String, Object> form(String name, Object... kinds) {
        Map<String, Object> form = new HashMap<>();
        form.put("name", name);
        form.put("categoryId", categoryId);
        form.put("onSale", true);
        form.put("images", new ArrayList<>());
        form.put("kinds", List.of(kinds));
        return form;
    }

    private static Map<String, Object> kind(Integer id, String title, int price, int quantity) {
        Map<String, Object> kind = new HashMap<>();
        kind.put("id", id);
        kind.put("title", title);
        kind.put("price", price);
        kind.put("quantity", quantity);
        return kind;
    }

    private static Map<String, String> spec(String name, String value) {
        return Map.of("name", name, "value", value);
    }

    private ResultActions saveCategorySpecs(Long category, String... names) throws Exception {
        return mockMvc.perform(put("/api/v1/admin/categories/{id}/specs", category).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(Map.of("names", names))));
    }

    private ResultActions suggestSpecs(Long category) throws Exception {
        return mockMvc.perform(get("/api/v1/admin/categories/{id}/spec-suggestions", category)).andExpect(status().isOk());
    }

    /** Starts from the database, like a new visitor. */
    private ResultActions publicDetail(String slug) throws Exception {
        entityManager.flush();
        entityManager.clear();
        return mockMvc.perform(get("/api/v1/products/{slug}", slug)).andExpect(status().isOk());
    }

    private ResultActions create(Map<String, Object> form) throws Exception {
        return mockMvc.perform(post("/api/v1/admin/goods").with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(form)));
    }

    private ResultActions update(int id, Map<String, Object> form) throws Exception {
        return mockMvc.perform(put("/api/v1/admin/goods/{id}", id).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(form)));
    }

    private ResultActions setOnSale(int id, boolean onSale) throws Exception {
        return mockMvc.perform(put("/api/v1/admin/goods/{id}/on-sale", id).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content("{\"onSale\":" + onSale + "}")).andExpect(status().isOk());
    }

    private ResultActions list(String tab) throws Exception {
        entityManager.flush();
        return mockMvc.perform(get("/api/v1/admin/goods").param("q", "qzdem").param("tab", tab)).andExpect(status().isOk());
    }

    private String upload(byte[] bytes) throws Exception {
        return JsonPath.read(body(mockMvc.perform(multipart("/api/v1/admin/images")
                .file(new MockMultipartFile("file", "anh", "image/jpeg", bytes)).with(csrf()))
                .andExpect(status().isCreated())), "$.url");
    }

    private int[] size(String url) throws Exception {
        byte[] bytes = mockMvc.perform(get(url.replace("/media/", "/api/v1/images/")))
                .andExpect(status().isOk())
                .andExpect(content().contentType(url.endsWith(".webp") ? "image/webp" : "image/jpeg"))
                .andExpect(header().string("Cache-Control", containsString("immutable")))
                .andReturn().getResponse().getContentAsByteArray();
        BufferedImage picture = ImageIO.read(new ByteArrayInputStream(bytes));
        return new int[]{picture.getWidth(), picture.getHeight()};
    }

    private static byte[] picture(int width, int height, String format) throws Exception {
        ByteArrayOutputStream output = new ByteArrayOutputStream();
        ImageIO.write(new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB), format, output);
        return output.toByteArray();
    }

    private static String body(ResultActions result) throws Exception {
        return result.andReturn().getResponse().getContentAsString(java.nio.charset.StandardCharsets.UTF_8);
    }

    private static int id(String body) {
        return JsonPath.read(body, "$.id");
    }
}
