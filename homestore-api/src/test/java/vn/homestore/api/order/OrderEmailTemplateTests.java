package vn.homestore.api.order;

import org.junit.jupiter.api.Test;
import vn.homestore.api.order.infrastructure.OrderEmailTemplate;
import vn.homestore.api.order.infrastructure.OrderEmailDetails;
import vn.homestore.api.order.domain.PaymentMethod;
import vn.homestore.api.shop.api.PublicShopResponse;
import vn.homestore.api.shop.api.ShopFooter;
import vn.homestore.api.shop.api.ShopPolicyController.Kind;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class OrderEmailTemplateTests {
    private static final Instant RECEIVED_AT = Instant.parse("2026-12-30T04:02:00Z");
    private static final String ORDER = "HS-20261230-123ABC";
    private static final OrderEmailDetails.Summary DETAILS = new OrderEmailDetails.Summary(
            List.of(new OrderEmailDetails.Line("Chảo inox <24 cm>", "Loại 24 cm", "CHAO-24", 2,
                            new BigDecimal("150000"), new BigDecimal("300000")),
                    new OrderEmailDetails.Line("Thớt gỗ", "30 cm", "THOT-30", 1,
                            new BigDecimal("120000"), new BigDecimal("120000"))),
            "VND", new BigDecimal("420000"), BigDecimal.ZERO, PaymentMethod.COD,
            new PublicShopResponse("0912345678", "0912345678", "https://m.me/shop.demo", "Địa chỉ thử",
                    null, null, null, List.of(), false,
                    new ShopFooter(null, "care@example.com", "https://www.facebook.com/shop.demo", null, null, null,
                            List.of(new ShopFooter.Link("Mẹo dùng đồ", "/news?topic=tips"),
                                    new ShopFooter.Link("Thông tin tham khảo", "https://partner.example/help"),
                                    new ShopFooter.Link("Đổi trả", "/chinh-sach-doi-tra"),
                                    new ShopFooter.Link("Đặt hàng", "/checkout")))), List.of(Kind.SHIPPING));

    @Test
    void rendersDifferentOrderActionsAndIncludesReadablePlainText() {
        var template = new OrderEmailTemplate("https://shop.example/");
        var customer = template.render(true, ORDER, RECEIVED_AT, DETAILS);
        assertThat(customer.subject()).contains("Đã nhận đơn", ORDER);
        assertThat(customer.html()).contains("https://shop.example/orders", "Chờ xác nhận", "11:02")
                .doesNotContain("/admin/orders");
        assertThat(customer.plain()).contains(ORDER, "https://shop.example/orders", "11:02");
        assertThat(customer.html()).contains("Chảo inox &lt;24 cm&gt;", "CHAO-24", "THOT-30", "300.000", "120.000",
                        "420.000", "Chờ shop xác nhận", "mailto:care@example.com")
                .contains("<th scope=\"col\" align=\"center\" style=\"white-space:nowrap\">Số lượng</th>",
                        "<strong>2</strong></td>", "Đơn giá", "google.com/maps/search",
                        "https://www.facebook.com/shop.demo", "https://m.me/shop.demo",
                        "https://shop.example/news?topic=tips", "https://partner.example/help",
                        "https://shop.example/chinh-sach-giao-hang")
                .doesNotContain("Chảo inox <24 cm>", "/chinh-sach-doi-tra", "/checkout");
        assertThat(customer.plain()).contains("2 ×", "420.000", "Chờ shop xác nhận", "care@example.com");

        var owner = template.render(false, ORDER, RECEIVED_AT, DETAILS);
        assertThat(owner.subject()).contains("Có đơn mới", ORDER);
        assertThat(owner.html()).contains("https://shop.example/admin/orders", "Mã đơn");
        assertThat(owner.plain()).contains(ORDER, "https://shop.example/admin/orders");
    }

    @Test
    void preservesInstructionsWithoutAPublicOriginAndEscapesMarkupInHtml() {
        var template = new OrderEmailTemplate("http://localhost:3000");
        var message = template.render(true, "<ABC>", RECEIVED_AT, DETAILS);
        assertThat(message.html()).contains("&lt;ABC&gt;", "Cách tra cứu đơn", "https://partner.example/help",
                        "https://www.facebook.com/shop.demo")
                .doesNotContain("localhost", "<ABC>", "Tra cứu đơn hàng</a>", "Mẹo dùng đồ", "Chính sách giao hàng");
        assertThat(message.plain()).contains("Cách tra cứu đơn").doesNotContain("localhost");
    }
}
