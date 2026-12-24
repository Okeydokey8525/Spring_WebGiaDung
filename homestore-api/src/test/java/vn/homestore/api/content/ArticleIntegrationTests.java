package vn.homestore.api.content;

import com.jayway.jsonpath.JsonPath;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithAnonymousUser;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;
import tools.jackson.databind.json.JsonMapper;
import vn.homestore.api.catalog.category.domain.Category;
import vn.homestore.api.catalog.category.infrastructure.CategoryRepository;
import vn.homestore.api.catalog.media.application.ImageStorage;
import vn.homestore.api.catalog.product.domain.Product;
import vn.homestore.api.catalog.product.domain.ProductStatus;
import vn.homestore.api.catalog.product.infrastructure.ProductRepository;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.empty;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@Transactional
@WithMockUser(roles = "ADMIN")
class ArticleIntegrationTests {

    private static final String ADMIN = "/api/v1/admin/articles";
    private static final String PUBLIC = "/api/v1/articles";
    private static final LocalDate TODAY = LocalDate.now();

    @Autowired private WebApplicationContext context;
    @Autowired private CategoryRepository categoryRepository;
    @Autowired private ProductRepository productRepository;
    @Autowired private ImageStorage imageStorage;
    @Autowired private EntityManager entityManager;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
        Category pans = categoryRepository.saveAndFlush(new Category("Chảo", "a-chao"));
        Category bedding = categoryRepository.saveAndFlush(new Category("Chăn", "a-chan"));
        product(pans, "Chảo gang");
        product(pans, "Chảo chống dính");
        product(bedding, "Chăn nỉ hoa");
    }

    @Test
    void shouldFindHashtagsAndGoodsByItself() throws Exception {
        create(form("Giữ chảo chống dính bền lâu", "Rửa chảo bằng nước ấm.", null, TODAY))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.slug").value("giu-chao-chong-dinh-ben-lau"))
                .andExpect(jsonPath("$.tags", contains("chảo")));

        mockMvc.perform(get(PUBLIC + "/giu-chao-chong-dinh-ben-lau"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.article.summary").value("Rửa chảo bằng nước ấm."))
                .andExpect(jsonPath("$.products[*].name", contains("Chảo chống dính", "Chảo gang")));
    }

    @Test
    void shouldFindGoodsNamedInTheTextOutsideTheMentionedKinds() throws Exception {
        preview("Hàng về", "Mẫu nỉ hoa có loại chăn dày.", null)
                .andExpect(jsonPath("$.products[*].name", contains("Chăn nỉ hoa")));
        preview("", "", null)
                .andExpect(jsonPath("$.tags", empty())).andExpect(jsonPath("$.products", empty()));
        preview("Hàng về", "Ghé shop nhé.", List.of("chăn"))
                .andExpect(jsonPath("$.products[*].name", contains("Chăn nỉ hoa")));
        preview("Hỏi '; DROP TABLE x --", "100% [a-z]_ \"#\" 'chảo'", null).andExpect(status().isOk());
    }

    @Test
    void shouldHideAnArticleUntilItsDay() throws Exception {
        create(form("Bài hẹn ngày mai", "Chăn mới.", null, TODAY.plusDays(1)))
                .andExpect(jsonPath("$.isWaiting").value(true));

        mockMvc.perform(get(PUBLIC + "/bai-hen-ngay-mai")).andExpect(status().isNotFound());
        mockMvc.perform(get(PUBLIC).param("tag", "chăn")).andExpect(jsonPath("$.items", empty()));
    }

    @Test
    void shouldListByHashtagAndPutSharedHashtagsFirst() throws Exception {
        create(form("Bài chăn một", "x", List.of("a-chăn"), TODAY.minusDays(9)));
        create(form("Bài chảo", "x", List.of("a-chảo"), TODAY));
        create(form("Bài chăn hai", "x", List.of("A-Chăn", "a-ấm"), TODAY));

        mockMvc.perform(get(PUBLIC).param("tag", "a-chăn"))
                .andExpect(jsonPath("$.items[*].title", contains("Bài chăn hai", "Bài chăn một")));
        mockMvc.perform(get(PUBLIC + "/bai-chan-hai"))
                .andExpect(jsonPath("$.others[0].title").value("Bài chăn một"))
                .andExpect(jsonPath("$.others[1].title").value("Bài chảo"));
    }

    @Test
    void shouldListByTopicAndGuessIt() throws Exception {
        create(form("A mẹo chọn chăn", "x", List.of(), TODAY)).andExpect(jsonPath("$.topic").value("TIPS"));
        Map<String, Object> form = form("A mẹo mà xếp chỗ khác", "x", List.of(), TODAY);
        form.put("topic", "OFFERS");
        create(form).andExpect(jsonPath("$.topic").value("OFFERS"));
        preview("Chăn mới về", "", null).andExpect(jsonPath("$.topic").value("NEW_GOODS"));

        mockMvc.perform(get(PUBLIC).param("topic", "OFFERS"))
                .andExpect(jsonPath("$.items[0].title").value("A mẹo mà xếp chỗ khác"))
                .andExpect(jsonPath("$.items[?(@.topic != 'OFFERS')]", empty()));
        mockMvc.perform(get(PUBLIC).param("topic", "khac")).andExpect(status().isBadRequest());
        form.put("topic", "khac");
        create(form).andExpect(status().isBadRequest());
    }

    @Test
    void shouldKeepPicturesInTheTextButNotReadThem() throws Exception {
        String url = imageStorage.save(png());
        String body = "Rửa bằng nước ấm.\n\n![Chăn nỉ hoa](" + url + ")\n\nPhơi khô.";
        create(form("Giữ chảo", body, null, TODAY))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.tags", contains("chảo")));
        mockMvc.perform(get(PUBLIC + "/giu-chao"))
                .andExpect(jsonPath("$.body").value(body))
                .andExpect(jsonPath("$.article.summary").value("Rửa bằng nước ấm. Phơi khô."));

        String missing = "![](/media/" + "0".repeat(32) + "-1200.jpg)";
        create(form("Ảnh không có", missing, null, TODAY)).andExpect(status().isBadRequest());
        create(form("Nhiều ảnh quá", ("![](" + url + ")\n").repeat(21), null, TODAY)).andExpect(status().isBadRequest());
    }

    @Test
    void shouldKeepTheAddressWhenEditedAndRefuseTheSameTitle() throws Exception {
        String saved = create(form("Tên cũ", "x", List.of("một", "hai"), TODAY))
                .andReturn().getResponse().getContentAsString();
        int id = JsonPath.read(saved, "$.id");
        create(form("Tên cũ", "y", null, TODAY)).andExpect(status().isConflict());

        mockMvc.perform(put(ADMIN + "/" + id).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content(json(form("Tên mới", "z", List.of("hai"), TODAY))))
                .andExpect(status().isOk());
        entityManager.clear();
        mockMvc.perform(get(PUBLIC + "/ten-cu"))
                .andExpect(jsonPath("$.article.title").value("Tên mới"))
                .andExpect(jsonPath("$.article.tags", contains("hai")));

        mockMvc.perform(delete(ADMIN + "/" + id).with(csrf())).andExpect(status().isNoContent());
        entityManager.flush();
        mockMvc.perform(get(ADMIN + "/" + id)).andExpect(status().isNotFound());
    }

    @Test
    void shouldRefuseIncompleteArticles() throws Exception {
        create(form(" ", "x", null, TODAY)).andExpect(status().isBadRequest());
        create(form("???", "x", null, TODAY)).andExpect(status().isBadRequest());
        create(form("Có tên", "", null, TODAY)).andExpect(status().isBadRequest());
        create(form("Có tên", "x", null, null)).andExpect(status().isBadRequest());
        Map<String, Object> form = form("Có tên", "x", null, TODAY);
        form.put("coverImageUrl", "https://example.com/a.jpg");
        create(form).andExpect(status().isBadRequest());
    }

    @Test
    @WithAnonymousUser
    void shouldLetCustomersOnlyRead() throws Exception {
        mockMvc.perform(get(PUBLIC)).andExpect(status().isOk());
        mockMvc.perform(get(ADMIN)).andExpect(status().isUnauthorized());
        create(form("Có tên", "x", null, TODAY)).andExpect(status().isUnauthorized());
    }

    private ResultActions preview(String title, String body, List<String> tags) throws Exception {
        Map<String, Object> form = new HashMap<>(Map.of("title", title, "body", body));
        form.put("tags", tags);
        return mockMvc.perform(post(ADMIN + "/preview").with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content(json(form)));
    }

    private ResultActions create(Map<String, Object> form) throws Exception {
        return mockMvc.perform(post(ADMIN).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content(json(form)));
    }

    private static byte[] png() throws Exception {
        ByteArrayOutputStream output = new ByteArrayOutputStream();
        ImageIO.write(new BufferedImage(8, 6, BufferedImage.TYPE_INT_RGB), "png", output);
        return output.toByteArray();
    }

    private static String json(Object value) {
        return JsonMapper.shared().writeValueAsString(value);
    }

    private static Map<String, Object> form(String title, String body, List<String> tags, LocalDate day) {
        Map<String, Object> form = new HashMap<>(Map.of("title", title, "body", body));
        form.put("tags", tags);
        form.put("publishedOn", day == null ? null : day.toString());
        return form;
    }

    private void product(Category category, String name) {
        productRepository.saveAndFlush(new Product(category.getId(), null, name,
                "a-" + name.length() + "-" + category.getId(), null, null, ProductStatus.ACTIVE, null, null));
    }
}
