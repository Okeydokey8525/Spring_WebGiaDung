package vn.homestore.api.content;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.test.context.support.WithAnonymousUser;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;
import tools.jackson.databind.json.JsonMapper;
import vn.homestore.api.catalog.media.application.ImageStorage;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.empty;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.anonymous;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@Transactional
@WithMockUser(roles = "ADMIN")
class NewsIntegrationTests {

    private static final String NEWS = "/api/v1/news";
    private static final String ARTICLES = "/api/v1/articles";
    private static final LocalDate TODAY = LocalDate.now();

    @Autowired private WebApplicationContext context;
    @Autowired private ImageStorage imageStorage;
    @Autowired private JdbcTemplate jdbc;

    private MockMvc mockMvc;
    private String picture;

    @BeforeEach
    void setUp() throws Exception {
        mockMvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
        jdbc.update("DELETE FROM dbo.articles");
        ByteArrayOutputStream output = new ByteArrayOutputStream();
        ImageIO.write(new BufferedImage(8, 6, BufferedImage.TYPE_INT_RGB), "png", output);
        picture = imageStorage.save(output.toByteArray());
    }

    @Test
    void shouldAnswerWithEmptyPartsWhenNothingIsPublished() throws Exception {
        article("Hẹn mai", "x", "TIPS", 1, "a");
        news().andExpect(jsonPath("$.featured", empty())).andExpect(jsonPath("$.latest", empty()))
                .andExpect(jsonPath("$.hotTopics", empty())).andExpect(jsonPath("$.mostViewed", empty()))
                .andExpect(jsonPath("$.popular", empty())).andExpect(jsonPath("$.products", empty()))
                .andExpect(jsonPath("$.blocks", empty())).andExpect(jsonPath("$.totalPages").value(0));
    }

    @Test
    void shouldHideAnArticleFromReadersWithoutDeletingItsContent() throws Exception {
        article("Cẩm nang thử ẩn", "Nội dung cần giữ", "TIPS", 0, "bep");
        String slug = "cam-nang-thu-an";
        long id = jdbc.queryForObject("SELECT id FROM dbo.articles WHERE slug = ?", Long.class, slug);
        views(slug, 50, 0);
        String admin = "/api/v1/admin/articles/" + id;
        var request = put(admin + "/visibility").contentType(MediaType.APPLICATION_JSON);
        mockMvc.perform(request.with(csrf()).content("{\"hidden\":true}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.hidden").value(true));
        mockMvc.perform(get(admin)).andExpect(jsonPath("$.body").value("Nội dung cần giữ"));
        mockMvc.perform(get(ARTICLES + "/" + slug)).andExpect(status().isNotFound());
        mockMvc.perform(get(ARTICLES)).andExpect(jsonPath("$.items", empty()));
        search("cẩm nang").andExpect(jsonPath("$.items", empty()));
        news().andExpect(jsonPath("$.featured", empty())).andExpect(jsonPath("$.popular", empty()));
        view(slug);
        org.assertj.core.api.Assertions.assertThat(jdbc.queryForObject(
                "SELECT SUM(views) FROM dbo.article_views WHERE article_id = ?", Long.class, id)).isEqualTo(50);
        mockMvc.perform(put(admin + "/visibility").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"hidden\":false}")).andExpect(status().isOk());
        mockMvc.perform(get(ARTICLES + "/" + slug)).andExpect(status().isOk());
    }

    @Test
    void shouldFeatureNewArticlesAndTheOnesCustomersRead() throws Exception {
        for (int age = 0; age < 6; age++) {
            article("Bài " + age, "x", "TIPS", -age);
        }
        news().andExpect(jsonPath("$.featured[*].title", contains("Bài 0", "Bài 1", "Bài 2", "Bài 3")))
                .andExpect(jsonPath("$.latest[*].title", contains("Bài 4", "Bài 5")));

        views("bai-5", 50, 1);
        news().andExpect(jsonPath("$.featured[*].title", contains("Bài 5", "Bài 0", "Bài 1", "Bài 2")));
    }

    @Test
    void shouldCountViewsAndShowMostViewedOnlyWithEnoughArticles() throws Exception {
        for (int age = 0; age < 8; age++) {
            article("Bài " + age, "x", "TIPS", age < 4 ? -age : -age - 20);
        }
        for (int age = 5; age < 8; age++) {
            view("bai-" + age);
        }
        news().andExpect(jsonPath("$.mostViewed", empty()));

        view("bai-4");
        view("bai-4");
        view("khong-co-bai-nay");
        news().andExpect(jsonPath("$.mostViewed[*].title", contains("Bài 4", "Bài 5", "Bài 6", "Bài 7")))
                .andExpect(jsonPath("$.popular[*].title", contains("Bài 4", "Bài 5", "Bài 6", "Bài 7")));
    }

    @Test
    void shouldKeepOldViewsForPopularArticlesOnly() throws Exception {
        for (int age = 0; age < 8; age++) {
            article("Bài " + age, "x", "TIPS", -age);
        }
        for (int age = 4; age < 8; age++) {
            views("bai-" + age, age, 60);
        }
        news().andExpect(jsonPath("$.mostViewed", empty()))
                .andExpect(jsonPath("$.popular[*].title", contains("Bài 7", "Bài 6", "Bài 5", "Bài 4")));
    }

    @Test
    void shouldGroupTheRestByTopicAndHashtag() throws Exception {
        for (int age = 0; age < 10; age++) {
            article("Bài " + age, "x", "NEW_GOODS", -age, "chăn");
        }
        article("Mẹo một", "x", "TIPS", -20, "ấm", "lẻ");
        article("Mẹo hai", "x", "TIPS", -21, "ấm");
        article("Shop một", "x", "SHOP_NEWS", -22);

        news().andExpect(jsonPath("$.blocks", hasSize(1)))
                .andExpect(jsonPath("$.blocks[0].topic").value("TIPS"))
                .andExpect(jsonPath("$.blocks[0].articles[*].title", contains("Mẹo một", "Mẹo hai")))
                .andExpect(jsonPath("$.hotTopics[*].tag", contains("chăn", "ấm")))
                .andExpect(jsonPath("$.hotTopics[0].articles").value(10))
                .andExpect(jsonPath("$.hotTopics[0].imageUrl").value(picture))
                .andExpect(jsonPath("$.totalPages").value(2));
    }

    @Test
    void shouldFindArticlesByWordsWithAndWithoutAccents() throws Exception {
        article("Giặt chăn nỉ", "Phơi chỗ thoáng.", "TIPS", -3);
        article("Đun nước", "Lót chăn dưới ấm.", "TIPS", -1, "siêu tốc");
        article("Rửa chân bàn", "Lau khô.", "TIPS", 0);
        article("Chăn hẹn mai", "x", "TIPS", 1);

        search("chăn").andExpect(jsonPath("$.items[*].title", contains("Giặt chăn nỉ", "Đun nước")))
                .andExpect(jsonPath("$.totalElements").value(2)).andExpect(jsonPath("$.totalPages").value(1));
        search("dun nuoc").andExpect(jsonPath("$.items[*].title", contains("Đun nước")));
        search("siêu tốc").andExpect(jsonPath("$.items[*].title", contains("Đun nước")));
        search("giặc chăn").andExpect(jsonPath("$.items", empty()));
        search("%_[a]'; --").andExpect(status().isOk());
        search("???").andExpect(jsonPath("$.items", empty()));
        mockMvc.perform(get(ARTICLES).param("q", "chan").param("size", "2").param("page", "1"))
                .andExpect(jsonPath("$.items", hasSize(1))).andExpect(jsonPath("$.totalPages").value(2));
    }

    @Test
    @WithAnonymousUser
    void shouldBeOpenToCustomersButNeedTheToken() throws Exception {
        news();
        mockMvc.perform(post(ARTICLES + "/bai/views").with(csrf())).andExpect(status().isNoContent());
        mockMvc.perform(post(ARTICLES + "/bai/views")).andExpect(status().isForbidden());
    }

    @Test
    void shouldRankOnlyVisibleArticlesWithViewsInsideTheSelectedWindow() throws Exception {
        article("Đọc hôm nay", "Mẹo lau nhà", "TIPS", -1);
        article("Đọc tuần này", "Mẹo lau nhà", "TIPS", -6);
        article("Đọc tháng này", "Mẹo lau nhà", "TIPS", -20);
        article("Bài đã ẩn", "Mẹo lau nhà", "TIPS", -1);
        views("doc-hom-nay", 2, 0);
        views("doc-tuan-nay", 4, 5);
        views("doc-thang-nay", 8, 19);
        views("bai-da-an", 50, 0);
        jdbc.update("UPDATE dbo.articles SET is_hidden = 1 WHERE slug = 'bai-da-an'");
        mockMvc.perform(get(NEWS + "/top").param("period", "day")).andExpect(status().isOk())
                .andExpect(jsonPath("$[*].title", contains("Đọc hôm nay")));
        mockMvc.perform(get(NEWS + "/top").param("period", "week")).andExpect(status().isOk())
                .andExpect(jsonPath("$[*].title", contains("Đọc tuần này", "Đọc hôm nay")));
        mockMvc.perform(get(NEWS + "/top").param("period", "month")).andExpect(status().isOk())
                .andExpect(jsonPath("$[*].title", contains("Đọc tháng này", "Đọc tuần này", "Đọc hôm nay")));
    }

    private ResultActions news() throws Exception {
        return mockMvc.perform(get(NEWS)).andExpect(status().isOk());
    }

    private ResultActions search(String text) throws Exception {
        return mockMvc.perform(get(ARTICLES).param("q", text)).andExpect(status().isOk());
    }

    private void view(String slug) throws Exception {
        mockMvc.perform(post(ARTICLES + "/" + slug + "/views").with(anonymous()).with(csrf())).andExpect(status().isNoContent());
    }

    private void views(String slug, int views, int daysAgo) {
        jdbc.update("INSERT INTO dbo.article_views (article_id, viewed_on, views) SELECT id, ?, ? FROM dbo.articles "
                + "WHERE slug = ?", TODAY.minusDays(daysAgo), views, slug);
    }

    private void article(String title, String body, String topic, int daysFromToday, String... tags) throws Exception {
        Map<String, Object> form = new HashMap<>(Map.of("title", title, "body", body, "topic", topic,
                "tags", List.of(tags), "coverImageUrl", picture,
                "publishedOn", TODAY.plusDays(daysFromToday).toString()));
        mockMvc.perform(post("/api/v1/admin/articles").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content(JsonMapper.shared().writeValueAsString(form))).andExpect(status().isCreated());
    }
}
