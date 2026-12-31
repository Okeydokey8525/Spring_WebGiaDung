package vn.homestore.api.shop;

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
import org.springframework.security.crypto.password.PasswordEncoder;
import vn.homestore.api.identity.domain.UserAccount;
import vn.homestore.api.identity.domain.UserRole;
import vn.homestore.api.identity.infrastructure.UserAccountRepository;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.empty;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@Transactional
@WithMockUser(username = "owner-settings-test@example.test", roles = "ADMIN")
class ShopSettingsIntegrationTests {

    private static final String ADMIN = "/api/v1/admin/shop";
    private static final String PUBLIC = "/api/v1/shop";

    @Autowired private WebApplicationContext context;
    @Autowired private UserAccountRepository accounts;
    @Autowired private PasswordEncoder passwordEncoder;
    private static final String PASSWORD = "TestSettings-only-240!";

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
        accounts.saveAndFlush(new UserAccount("Chủ shop thử", "owner-settings-test@example.test",
                passwordEncoder.encode(PASSWORD), UserRole.ADMIN));
    }

    @Test
    void shouldShowCustomersTheContactButNeverTheBankAccount() throws Exception {
        save("""
                {"phone": "+84 912 345 678", "zalo": " ", "address": " Thôn Thử ",
                 "bankName": "Ngân hàng Thử", "bankAccountNumber": "0011.2233", "bankAccountName": "NGUYEN VAN THU",
                 "paymentPassword": "%s"}""".formatted(PASSWORD))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.bankAccountNumber").value("00112233"));

        mockMvc.perform(get(PUBLIC))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.phone").value("0912345678"))
                .andExpect(jsonPath("$.zalo").isEmpty())
                .andExpect(jsonPath("$.address").value("Thôn Thử"))
                .andExpect(jsonPath("$.bankAccountNumber").doesNotExist())
                .andExpect(jsonPath("$.bankAccountName").doesNotExist())
                .andExpect(jsonPath("$.transferQrUrl").doesNotExist());

        save("{\"paymentPassword\":\"" + PASSWORD + "\"}").andExpect(status().isOk());
        mockMvc.perform(get(PUBLIC)).andExpect(jsonPath("$.phone").isEmpty());
    }

    @Test
    void shouldRequireOwnerPasswordAndMatchVietQrAccount() throws Exception {
        String profile = """
                {"bankName":"Ngân hàng kiểm thử","bankAccountNumber":"00112233","bankAccountName":"QA"}
                """.strip();
        save(profile).andExpect(status().isBadRequest());
        save(profile.substring(0, profile.length() - 1) + ",\"paymentPassword\":\"wrong-password\"}")
                .andExpect(status().isBadRequest());

        String beneficiary = tlv("00", "000001") + tlv("01", "00112233");
        String provider = tlv("00", "A000000727") + tlv("01", beneficiary) + tlv("02", "QRIBFTTA");
        String payload = tlv("00", "01") + tlv("01", "11") + tlv("38", provider);
        var matrix = new com.google.zxing.qrcode.QRCodeWriter().encode(payload,
                com.google.zxing.BarcodeFormat.QR_CODE, 330, 330);
        var image = new java.awt.image.BufferedImage(330, 330, java.awt.image.BufferedImage.TYPE_INT_RGB);
        for (int y = 0; y < 330; y++) {
            for (int x = 0; x < 330; x++) {
                image.setRGB(x, y, matrix.get(x, y) ? 0 : 0xffffff);
            }
        }
        var bytes = new java.io.ByteArrayOutputStream();
        javax.imageio.ImageIO.write(image, "png", bytes);
        var upload = new org.springframework.mock.web.MockMultipartFile("file", "qa.png", "image/png", bytes.toByteArray());
        var created = mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .multipart(ADMIN + "/transfer-image").file(upload).with(csrf()))
                .andExpect(status().isCreated()).andReturn();
        String url = com.jayway.jsonpath.JsonPath.read(created.getResponse().getContentAsString(), "$.url");
        String imagePath = url.replace("/api/backend/v1", "/api/v1");
        mockMvc.perform(get(imagePath)).andExpect(status().isNotFound());
        String fields = ",\"paymentPassword\":\"" + PASSWORD + "\",\"transferQrUrl\":\"" + url + "\"}";
        String withQr = profile.substring(0, profile.length() - 1) + fields;
        save(withQr.replace("00112233", "99887766")).andExpect(status().isBadRequest());
        save(withQr).andExpect(status().isOk()).andExpect(jsonPath("$.transferQrUrl").value(url));
        mockMvc.perform(get(imagePath)).andExpect(status().isOk())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.header()
                        .string("Cache-Control", "no-store"));
        mockMvc.perform(get(PUBLIC)).andExpect(jsonPath("$.transferQrUrl").doesNotExist());
    }

    private static String tlv(String tag, String value) {
        return "%s%02d%s".formatted(tag, value.length(), value);
    }

    @Test
    void shouldSwitchOrderingWithoutTouchingTheRest() throws Exception {
        save("{\"address\": \"Thôn Thử\"}");
        for (boolean isOpen : new boolean[] {true, false}) {
            switchOrdering("{\"isOpen\": " + isOpen + "}")
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.address").value("Thôn Thử"));
            save("{\"address\": \"Thôn Thử\"}").andExpect(jsonPath("$.isOrderingOpen").value(isOpen));
            mockMvc.perform(get(PUBLIC)).andExpect(jsonPath("$.isOrderingOpen").value(isOpen));
        }
        switchOrdering("{}").andExpect(status().isBadRequest());
    }

    @Test
    void shouldShowOnlyThePromisesTheOwnerWrote() throws Exception {
        save("{\"promises\": [\" Đổi hàng  vỡ khi nhận \", \" \", \"Kiểm hàng trước khi trả tiền\"]}").andExpect(status().isOk());
        mockMvc.perform(get(PUBLIC)).andExpect(jsonPath("$.promises",
                contains("Đổi hàng vỡ khi nhận", "Kiểm hàng trước khi trả tiền")));

        save("{\"promises\": [\"1\", \"2\", \"3\", \"4\", \"5\", \"6\", \"7\"]}").andExpect(status().isBadRequest());
        save("{\"promises\": [\" \"]}").andExpect(jsonPath("$.promises").isEmpty());
    }

    @Test
    void shouldPublishPoliciesSeparatelyFromTheirDrafts() throws Exception {
        String admin = ADMIN + "/policies";
        String reader = PUBLIC + "/policies";
        mockMvc.perform(get(reader)).andExpect(status().isOk()).andExpect(jsonPath("$", empty()));
        mockMvc.perform(put(admin + "/SHIPPING").contentType(MediaType.APPLICATION_JSON)
                .content("{\"action\":\"PUBLISH\",\"body\":\"chưa có token\"}")).andExpect(status().isForbidden());
        policy("SHIPPING", "{\"action\":\"PUBLISH\",\"body\":\" \"}").andExpect(status().isBadRequest());
        policy("SHIPPING", "{\"action\":\"SAVE_DRAFT\",\"body\":\"Bản nháp\"}").andExpect(status().isOk());
        mockMvc.perform(get(reader)).andExpect(jsonPath("$", empty()));
        policy("SHIPPING", "{\"action\":\"PUBLISH\",\"body\":\"Bản công bố\"}").andExpect(status().isOk());
        policy("SHIPPING", "{\"action\":\"SAVE_DRAFT\",\"body\":\"Sửa sau\"}").andExpect(status().isOk());
        policy("RETURNS", "{\"action\":\"PUBLISH\",\"body\":\"Đổi trả\"}").andExpect(status().isOk());
        mockMvc.perform(get(reader)).andExpect(jsonPath("$[*].body", contains("Đổi trả", "Bản công bố")))
                .andExpect(jsonPath("$[1].draftBody").doesNotExist());
        policy("SHIPPING", "{\"action\":\"HIDE\"}").andExpect(status().isOk())
                .andExpect(jsonPath("$.draftBody").value("Sửa sau"));
        mockMvc.perform(get(reader)).andExpect(jsonPath("$[*].kind", contains("RETURNS")));
    }

    @Test
    void shouldTurnAFacebookLinkIntoAChatLink() throws Exception {
        String[][] links = {
                {"https://www.facebook.com/giadungthu", "https://m.me/giadungthu"},
                {"facebook.com/giadung.thu/?locale=vi_VN", "https://m.me/giadung.thu"},
                {"https://www.facebook.com/profile.php?id=61550000000001&mibextid=abc", "https://m.me/61550000000001"},
                {"m.me/giadungthu", "https://m.me/giadungthu"},
                {"https://www.facebook.com/messages/t/61550000000001", "https://m.me/61550000000001"}};
        for (String[] link : links) {
            save("{\"messengerUrl\": \"" + link[0] + "\"}").andExpect(status().isOk());
            mockMvc.perform(get(PUBLIC)).andExpect(jsonPath("$.messengerUrl").value(link[1]));
        }
        for (String wrong : new String[] {"javascript:alert(1)", "https://example.com/giadungthu",
                "https://facebook.com.example.com/thu", "https://www.facebook.com/share/abc123", "facebook.com"}) {
            save("{\"messengerUrl\": \"" + wrong + "\"}").andExpect(status().isBadRequest());
        }
    }

    @Test
    void shouldRefuseWrongDetails() throws Exception {
        save("{\"phone\": \"12345\"}").andExpect(status().isBadRequest());
        save("{\"zalo\": \"chưa có\"}").andExpect(status().isBadRequest());
        save("{\"bankAccountNumber\": \"00112233\"}").andExpect(status().isBadRequest());
        save("{\"bankAccountNumber\": \"số nhà\", \"bankName\": \"A\", \"bankAccountName\": \"B\"}")
                .andExpect(status().isBadRequest());
        save("{\"transferQrUrl\": \"https://example.com/qr.jpg\"}").andExpect(status().isBadRequest());
        save("{\"address\": \"" + "a".repeat(201) + "\"}").andExpect(status().isBadRequest());
    }

    @Test
    @WithAnonymousUser
    void shouldLetCustomersOnlyRead() throws Exception {
        mockMvc.perform(get(PUBLIC)).andExpect(status().isOk());
        mockMvc.perform(get(ADMIN)).andExpect(status().isUnauthorized());
        mockMvc.perform(get(PUBLIC + "/policies")).andExpect(status().isOk());
        mockMvc.perform(get(ADMIN + "/policies")).andExpect(status().isUnauthorized());
        save("{}").andExpect(status().isUnauthorized());
        switchOrdering("{\"isOpen\": true}").andExpect(status().isUnauthorized());
    }

    @Test
    @WithMockUser(roles = "CUSTOMER")
    void shouldKeepSettingsFromSignedInCustomers() throws Exception {
        mockMvc.perform(get(ADMIN)).andExpect(status().isForbidden());
        mockMvc.perform(get(ADMIN + "/policies")).andExpect(status().isForbidden());
        switchOrdering("{\"isOpen\": true}").andExpect(status().isForbidden());
    }

    private ResultActions save(String form) throws Exception {
        return mockMvc.perform(put(ADMIN).with(csrf()).contentType(MediaType.APPLICATION_JSON).content(form));
    }

    private ResultActions policy(String key, String form) throws Exception {
        return mockMvc.perform(put(ADMIN + "/policies/" + key).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content(form));
    }

    private ResultActions switchOrdering(String form) throws Exception {
        return mockMvc.perform(put(ADMIN + "/ordering").with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content(form));
    }
}
