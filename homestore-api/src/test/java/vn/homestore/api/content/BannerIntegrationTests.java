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
import vn.homestore.api.content.banner.api.PublicBannerResponse;
import vn.homestore.api.content.banner.application.BannerService;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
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
class BannerIntegrationTests {

    private static final String ADMIN = "/api/v1/admin/banners";
    /** Far in the future, so banners left in the database never mix in. */
    private static final LocalDate DAY = LocalDate.of(2099, 5, 20);

    @Autowired private WebApplicationContext context;
    @Autowired private BannerService bannerService;
    @Autowired private CategoryRepository categoryRepository;
    @Autowired private ProductRepository productRepository;
    @Autowired private ImageStorage imageStorage;
    @Autowired private EntityManager entityManager;

    private MockMvc mockMvc;
    private String photo;
    private Category category;

    @BeforeEach
    void setUp() throws Exception {
        mockMvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
        category = categoryRepository.saveAndFlush(new Category("Chăn ga", "b-chan-ga"));
        ByteArrayOutputStream bytes = new ByteArrayOutputStream();
        ImageIO.write(new BufferedImage(500, 200, BufferedImage.TYPE_INT_RGB), "jpg", bytes);
        photo = imageStorage.save(bytes.toByteArray());
    }

    @Test
    void shouldShowFromTheFirstDayToTheLastDay() throws Exception {
        Map<String, Object> form = form("Chăn ga đón Tết", DAY, DAY.plusDays(2));
        form.put("categoryId", category.getId());
        create(form).andExpect(status().isCreated())
                .andExpect(jsonPath("$.linkName").value("Chăn ga"))
                .andExpect(jsonPath("$.status").value("COMING"));

        assertThat(titlesOn(DAY.minusDays(1))).isEmpty();
        assertThat(titlesOn(DAY)).containsExactly("Chăn ga đón Tết");
        assertThat(titlesOn(DAY.plusDays(2))).containsExactly("Chăn ga đón Tết");
        assertThat(titlesOn(DAY.plusDays(3))).isEmpty();
        assertThat(bannerService.showing(DAY).get(0).categorySlug()).isEqualTo("b-chan-ga");
    }

    @Test
    void shouldShowTheFiveNewestInTheMiddleAndTheTwoNewestBesideThem() throws Exception {
        for (int i = 1; i <= 6; i++) {
            create(form("Giữa " + i, DAY.plusDays(i), null)).andExpect(jsonPath("$.place").value("MAIN"));
        }
        for (int i = 1; i <= 3; i++) {
            Map<String, Object> side = form("Bên " + i, DAY.plusDays(i), null);
            side.put("place", "SIDE");
            create(side).andExpect(jsonPath("$.place").value("SIDE"));
        }

        assertThat(titlesOn(DAY.plusDays(30)))
                .containsExactly("Giữa 6", "Giữa 5", "Giữa 4", "Giữa 3", "Giữa 2", "Bên 3", "Bên 2");
    }

    @Test
    void shouldOpenAllGoodsWhenTheLinkIsGone() throws Exception {
        Product pot = productRepository.saveAndFlush(new Product(
                category.getId(), null, "Nồi", "b-noi", null, null, ProductStatus.ACTIVE, null, null));
        Map<String, Object> toProduct = form("Nồi mới", DAY, null);
        toProduct.put("productId", pot.getId());
        create(toProduct).andExpect(status().isCreated());
        assertThat(bannerService.showing(DAY).get(0).productSlug()).isEqualTo("b-noi");

        pot.archive();
        productRepository.saveAndFlush(pot);
        assertThat(bannerService.showing(DAY).get(0).productSlug()).isNull();

        Category empty = categoryRepository.saveAndFlush(new Category("Quạt", "b-quat"));
        Map<String, Object> toCategory = form("Quạt mát", DAY.plusDays(1), null);
        toCategory.put("categoryId", empty.getId());
        create(toCategory).andExpect(status().isCreated());
        categoryRepository.delete(empty);
        entityManager.flush();
        entityManager.clear();
        PublicBannerResponse banner = bannerService.showing(DAY.plusDays(1)).get(0);
        assertThat(banner.title()).isEqualTo("Quạt mát");
        assertThat(banner.categorySlug()).isNull();
    }

    @Test
    void shouldExplainWhatIsWrong() throws Exception {
        create(form(" ", null, null)).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.title").value("Nhập câu ghi trên banner."))
                .andExpect(jsonPath("$.errors.startsOn").value("Chọn ngày bắt đầu."));
        create(form("Sai ngày", DAY, DAY.minusDays(1))).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("Ngày kết thúc phải từ ngày bắt đầu trở đi."));

        Map<String, Object> elsewhere = form("Ảnh ngoài", DAY, null);
        elsewhere.put("phoneImageUrl", "https://example.com/a.jpg");
        create(elsewhere).andExpect(status().isBadRequest());

        Map<String, Object> twoLinks = form("Hai chỗ", DAY, null);
        twoLinks.put("categoryId", category.getId());
        twoLinks.put("productId", 1);
        create(twoLinks).andExpect(status().isBadRequest());

        Map<String, Object> discounts = form("Xả hàng", DAY, null);
        discounts.put("opensDiscounts", true);
        create(discounts).andExpect(status().isCreated());
        assertThat(bannerService.showing(DAY).get(0).opensDiscounts()).isTrue();
        discounts.put("categoryId", category.getId());
        create(discounts).andExpect(status().isBadRequest());
    }

    @Test
    void shouldEditAndRemove() throws Exception {
        LocalDate today = LocalDate.now();
        Integer id = JsonPath.read(create(form("Cũ", today, today)).andExpect(jsonPath("$.status").value("SHOWING"))
                .andReturn().getResponse().getContentAsString(), "$.id");

        mockMvc.perform(put(ADMIN + "/" + id).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content(json(form("Mới", today.minusDays(3), today.minusDays(1)))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Mới"))
                .andExpect(jsonPath("$.status").value("ENDED"));

        mockMvc.perform(delete(ADMIN + "/" + id).with(csrf())).andExpect(status().isNoContent());
        mockMvc.perform(get(ADMIN + "/" + id)).andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value("Không tìm thấy banner này"));
    }

    @Test
    @WithAnonymousUser
    void shouldLetVisitorsReadOnlyWhatIsShowing() throws Exception {
        mockMvc.perform(get("/api/v1/banners")).andExpect(status().isOk()).andExpect(jsonPath("$").isArray());
        mockMvc.perform(get(ADMIN)).andExpect(status().isUnauthorized());
    }

    @Test
    @WithMockUser(roles = "CUSTOMER")
    void shouldKeepCustomersFromPosting() throws Exception {
        mockMvc.perform(post(ADMIN).with(csrf()).contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isForbidden());
    }

    private List<String> titlesOn(LocalDate day) {
        return bannerService.showing(day).stream().map(PublicBannerResponse::title).toList();
    }

    private Map<String, Object> form(String title, LocalDate startsOn, LocalDate endsOn) {
        Map<String, Object> form = new HashMap<>();
        form.put("title", title);
        form.put("wideImageUrl", photo);
        form.put("phoneImageUrl", photo);
        form.put("startsOn", startsOn == null ? null : startsOn.toString());
        form.put("endsOn", endsOn == null ? null : endsOn.toString());
        return form;
    }

    private static String json(Object value) {
        return JsonMapper.builder().build().writeValueAsString(value);
    }

    private ResultActions create(Map<String, Object> form) throws Exception {
        return mockMvc.perform(post(ADMIN).with(csrf()).contentType(MediaType.APPLICATION_JSON).content(json(form)));
    }
}
