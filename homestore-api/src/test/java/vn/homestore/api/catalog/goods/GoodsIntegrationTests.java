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
                .andExpect(content().contentType(MediaType.IMAGE_JPEG))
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
