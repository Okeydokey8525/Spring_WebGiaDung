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

import static org.hamcrest.Matchers.contains;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@Transactional
@WithMockUser(roles = "ADMIN")
class ShopSettingsIntegrationTests {

    private static final String ADMIN = "/api/v1/admin/shop";
    private static final String PUBLIC = "/api/v1/shop";

    @Autowired private WebApplicationContext context;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
    }

    @Test
    void shouldShowCustomersTheContactButNeverTheBankAccount() throws Exception {
        save("""
                {"phone": "+84 912 345 678", "zalo": " ", "address": " Thôn Thử ",
                 "bankName": "Ngân hàng Thử", "bankAccountNumber": "0011.2233", "bankAccountName": "NGUYEN VAN THU"}""")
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

        save("{}").andExpect(status().isOk());
        mockMvc.perform(get(PUBLIC)).andExpect(jsonPath("$.phone").isEmpty());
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
        save("{}").andExpect(status().isUnauthorized());
        switchOrdering("{\"isOpen\": true}").andExpect(status().isUnauthorized());
    }

    @Test
    @WithMockUser(roles = "CUSTOMER")
    void shouldKeepSettingsFromSignedInCustomers() throws Exception {
        mockMvc.perform(get(ADMIN)).andExpect(status().isForbidden());
        switchOrdering("{\"isOpen\": true}").andExpect(status().isForbidden());
    }

    private ResultActions save(String form) throws Exception {
        return mockMvc.perform(put(ADMIN).with(csrf()).contentType(MediaType.APPLICATION_JSON).content(form));
    }

    private ResultActions switchOrdering(String form) throws Exception {
        return mockMvc.perform(put(ADMIN + "/ordering").with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content(form));
    }
}
