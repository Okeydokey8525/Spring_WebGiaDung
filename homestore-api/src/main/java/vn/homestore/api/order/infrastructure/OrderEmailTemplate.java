package vn.homestore.api.order.infrastructure;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.util.HtmlUtils;
import org.springframework.web.util.UriUtils;
import vn.homestore.api.order.infrastructure.OrderEmailDetails.Summary;
import vn.homestore.api.shop.api.ShopPolicyController.Kind;

import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.text.NumberFormat;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.Locale;
import java.util.ArrayList;
import java.util.Currency;
import java.util.List;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.stream.Collectors;

@Component
public class OrderEmailTemplate {
    public static final String BRAND = "Gia Dụng Trâm Ank";
    private static final DateTimeFormatter TIME = DateTimeFormatter.ofPattern("HH:mm '·' dd/MM/uuuu", Locale.ROOT)
            .withZone(ZoneId.of("Asia/Ho_Chi_Minh"));

    public record Message(String subject, String plain, String html) {}
    private record Field(String label, String value) {}
    private record Contact(String label, String value, String url) {}

    private final URI site;

    public OrderEmailTemplate(@Value("${homestore.order-notice.site-url:}") String siteUrl) {
        site = httpsOrigin(siteUrl);
    }

    public Message render(boolean toCustomer, String orderNumber, Instant receivedAt, Summary order) {
        String title = toCustomer ? "Shop đã nhận đơn của bạn" : "Có đơn mới cần xác nhận";
        String label = toCustomer ? "Đơn hàng của bạn" : "Thông báo cửa hàng";
        String intro = toCustomer
                ? "Cảm ơn bạn đã đặt hàng tại Gia Dụng Trâm Ank. Shop sẽ kiểm tra hàng và liên hệ qua số điện thoại bạn đã điền."
                : "Website vừa nhận một đơn hàng. Anh/chị có thể mở mục Đơn hàng để kiểm tra các món và xác nhận với khách.";
        String nextTitle = toCustomer ? "Cách tra cứu đơn" : "Việc cần làm";
        String next = toCustomer
                ? "Mở mục Tra cứu đơn hàng trên website của shop. Nhập mã đơn bên trên và số điện thoại đặt hàng."
                : "Vào Quản trị, mở Đơn hàng và tìm theo mã đơn bên trên để xem SKU, số lượng và thông tin giao hàng.";
        String footer = toCustomer
                ? "Cảm ơn bạn đã mua sắm cùng Gia Dụng Trâm Ank. Nếu bạn chưa đặt đơn này, bạn có thể bỏ qua thư."
                : "Cảm ơn anh/chị đã kiểm tra đơn. Đây là thư thông báo tự động từ Gia Dụng Trâm Ank.";
        String button = toCustomer ? "Tra cứu đơn hàng" : "Mở quản trị đơn hàng";
        URI link = site == null ? null : site.resolve(toCustomer ? "/orders" : "/admin/orders");
        String time = TIME.format(receivedAt) + " (giờ Việt Nam)";
        String subject = "[%s] %s %s".formatted(BRAND, toCustomer ? "Đã nhận đơn" : "Có đơn mới", orderNumber);
        var money = NumberFormat.getCurrencyInstance(Locale.forLanguageTag("vi-VN"));
        money.setCurrency(Currency.getInstance(order.currency()));
        List<Field> totals = totals(order, money);
        List<Contact> contacts = contacts(order);
        List<Contact> links = footerLinks(order);
        String plainLines = order.lines().stream()
                .map(line -> "- %s | %s | SKU %s | Số lượng %d × %s = %s".formatted(line.name(),
                        line.variant(), line.sku(), line.quantity(), money.format(line.price()), money.format(line.total())))
                .collect(Collectors.joining("\n"));
        String plainTotals = totals.stream().map(field -> field.label() + ": " + field.value())
                .collect(Collectors.joining("\n"));
        String plain = """
                %s

                %s

                Mã đơn %s
                Trạng thái khi đặt: Chờ xác nhận
                Thời gian nhận đơn: %s

                Sản phẩm trong đơn
                %s

                %s

                %s
                %s
                %s

                %s
                %s
                %s
                """.formatted(title, intro, orderNumber, time, plainLines, plainTotals, nextTitle, next,
                link == null ? "" : button + ": " + link, footer,
                footerText("Liên hệ", contacts), footerText("Liên kết hữu ích", links));
        String action = link == null ? "" : """
                <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin-top:20px">
                  <tr><td bgcolor="#f4ca57" style="border-radius:8px;padding:13px 19px">
                    <a href="%s" style="color:#163b30;font-size:15px;font-weight:bold;text-decoration:none;display:inline-block">%s</a>
                  </td></tr>
                </table>
                """.formatted(escape(link.toASCIIString()), escape(button));
        String html = """
                <!doctype html>
                <html lang="vi">
                <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
                <title>%s</title></head>
                <body style="margin:0;padding:0;background-color:#edf2ec;color:#243b32;font-family:Arial,Helvetica,sans-serif">
                <div style="display:none;max-height:0;max-width:0;overflow:hidden;opacity:0;mso-hide:all">%s · %s</div>
                <table role="presentation" width="100%%" cellspacing="0" cellpadding="0" border="0" bgcolor="#edf2ec">
                  <tr><td align="center" style="padding:20px 12px">
                    <!--[if mso]><table role="presentation" width="580" cellpadding="0" cellspacing="0"><tr><td><![endif]-->
                    <table role="presentation" width="100%%" cellspacing="0" cellpadding="0" border="0" bgcolor="#ffffff"
                        style="max-width:580px;border:1px solid #d6e1d8;border-radius:14px;overflow:hidden">
                      <tr><td bgcolor="#124b39" style="padding:21px 24px;border-bottom:4px solid #f4ca57">
                        <p style="color:#ffffff;font-size:19px;line-height:1.35;font-weight:bold;margin:0">%s</p>
                        <p style="color:#d2e8dc;font-size:13px;line-height:1.5;margin:5px 0 0">%s</p>
                      </td></tr>
                      <tr><td style="padding:25px 24px 24px">
                        <h1 style="color:#123c2f;font-size:25px;line-height:1.3;margin:0 0 10px">%s</h1>
                        <p style="font-size:15px;line-height:1.65;margin:0 0 20px">%s</p>
                        <table role="presentation" width="100%%" cellspacing="0" cellpadding="0" border="0" bgcolor="#eff6ef"
                            style="border:1px solid #dce9dc;border-radius:10px">
                          <tr><td style="padding:16px;color:#1a4736">
                            <p style="font-size:13px;line-height:1.4;margin:0">Mã đơn</p>
                            <p style="font-size:19px;line-height:1.4;font-weight:bold;overflow-wrap:anywhere;margin:3px 0 12px">%s</p>
                            <p style="font-size:14px;line-height:1.5;margin:0">Trạng thái khi đặt <strong>Chờ xác nhận</strong></p>
                            <p style="font-size:13px;line-height:1.5;margin:2px 0 0">%s</p>
                          </td></tr>
                        </table>
                        %s
                        <h2 style="color:#123c2f;font-size:16px;line-height:1.4;margin:22px 0 6px">%s</h2>
                        <p style="font-size:15px;line-height:1.65;margin:0">%s</p>
                        %s
                      </td></tr>
                      <tr><td bgcolor="#163b30" style="border-top:4px solid #f4ca57;padding:20px 24px;color:#e8f2eb">
                        <p style="font-size:16px;font-weight:bold;margin:0 0 8px">%s</p>
                        %s
                        %s
                        <p style="font-size:13px;line-height:1.65;margin:12px 0 0;color:#d8e6db">%s</p>
                      </td></tr>
                    </table>
                    <!--[if mso]></td></tr></table><![endif]-->
                  </td></tr>
                </table></body></html>
                """.formatted(escape(title), escape(title), escape(orderNumber), escape(BRAND), escape(label),
                escape(title), escape(intro), escape(orderNumber), escape(time), orderTable(order, money, totals),
                escape(nextTitle), escape(next), action, escape(BRAND), footerHtml("Liên hệ", contacts),
                footerHtml("Liên kết hữu ích", links), escape(footer));
        return new Message(subject, plain, html);
    }

    private static List<Field> totals(Summary order, NumberFormat money) {
        var rows = new ArrayList<Field>();
        rows.add(new Field("Tiền hàng", money.format(order.subtotal())));
        if (order.discount().signum() > 0) {
            rows.add(new Field("Giảm giá", "−" + money.format(order.discount())));
        }
        rows.add(new Field("Phí giao hàng", "Chờ shop xác nhận"));
        rows.add(new Field("Tạm tính chưa gồm phí giao", money.format(order.subtotal().subtract(order.discount()))));
        rows.add(new Field("Hình thức thanh toán", switch (order.payment()) {
            case COD -> "Thanh toán khi nhận hàng";
            case BANK_TRANSFER -> "Chuyển khoản sau khi shop chốt đơn";
            case MOMO -> "MoMo";
            case VNPAY -> "VNPAY";
        }));
        return rows;
    }

    private static String orderTable(Summary order, NumberFormat money, List<Field> totals) {
        StringBuilder html = new StringBuilder("""
                <h2 style="font-size:18px;margin:25px 0 10px;color:#123c2f">Sản phẩm trong đơn</h2>
                <table width="100%" cellspacing="0" cellpadding="9" style="border-collapse:collapse;font-size:14px;line-height:1.5">
                <tr bgcolor="#eff6ef"><th scope="col" align="left">Sản phẩm</th>
                <th scope="col" align="center" style="white-space:nowrap">Số lượng</th>
                <th scope="col" align="right">Thành tiền</th></tr>
                """);
        for (var line : order.lines()) {
            html.append("""
                    <tr><td style="border-bottom:1px solid #e1e8e1;overflow-wrap:anywhere">
                      <strong>%s</strong><br><span style="color:#466256">%s · SKU %s<br>Đơn giá %s</span>
                    </td><td align="center" valign="top" style="border-bottom:1px solid #e1e8e1"><strong>%d</strong></td>
                    <td align="right" valign="top" style="border-bottom:1px solid #e1e8e1"><strong>%s</strong></td></tr>
                    """.formatted(escape(line.name()), escape(line.variant()), escape(line.sku()),
                    escape(money.format(line.price())), line.quantity(), escape(money.format(line.total()))));
        }
        html.append("</table><table role=\"presentation\" width=\"100%\" cellspacing=\"0\" cellpadding=\"5\""
                + " style=\"margin-top:15px;font-size:14px;line-height:1.5\">");
        for (Field field : totals) {
            html.append("<tr><td>").append(escape(field.label())).append("</td><td align=\"right\"><strong>")
                    .append(escape(field.value())).append("</strong></td></tr>");
        }
        return html.append("</table>").toString();
    }

    private List<Contact> contacts(Summary order) {
        var contacts = new ArrayList<Contact>();
        var shop = order.shop();
        var settings = shop.footer();
        if (shop.address() != null) {
            String maps = "https://www.google.com/maps/search/?api=1&query="
                    + UriUtils.encodeQueryParam(shop.address(), StandardCharsets.UTF_8);
            contacts.add(new Contact("Địa chỉ", shop.address(), maps));
        }
        if (shop.openingHours() != null) contacts.add(new Contact("Giờ bán", shop.openingHours(), null));
        if (shop.phone() != null) contacts.add(new Contact("Điện thoại", shop.phone(), "tel:" + shop.phone()));
        if (shop.zalo() != null) contacts.add(new Contact("Zalo", shop.zalo(), "https://zalo.me/" + shop.zalo()));
        if (settings != null && settings.supportEmail() != null) {
            String email = settings.supportEmail();
            contacts.add(new Contact("Email hỗ trợ", email, "mailto:" + UriUtils.encode(email, StandardCharsets.UTF_8).replace("%40", "@")));
        }
        if (settings != null && settings.facebookUrl() != null) contacts.add(new Contact("Trang Facebook", "", settings.facebookUrl()));
        if (shop.messengerUrl() != null) contacts.add(new Contact("Nhắn Messenger", "", shop.messengerUrl()));
        return contacts;
    }

    private List<Contact> footerLinks(Summary order) {
        Map<String, Contact> links = new LinkedHashMap<>();
        if (site != null) {
            addLink(links, "Trang chủ", site.resolve("/"));
            addLink(links, "Tất cả các món", site.resolve("/products"));
            addLink(links, "Tin tức", site.resolve("/news"));
            addLink(links, "Tra cứu đơn hàng", site.resolve("/orders"));
            if (order.publishedPolicies().contains(Kind.SHIPPING)) {
                addLink(links, "Chính sách giao hàng", site.resolve("/chinh-sach-giao-hang"));
            }
            if (order.publishedPolicies().contains(Kind.RETURNS)) {
                addLink(links, "Chính sách đổi trả", site.resolve("/chinh-sach-doi-tra"));
            }
        }
        var settings = order.shop().footer();
        if (settings != null && settings.links() != null) {
            for (var custom : settings.links()) {
                URI target = publicFooterUrl(custom.url(), order);
                if (target != null) addLink(links, custom.label(), target);
            }
        }
        return List.copyOf(links.values());
    }

    private URI publicFooterUrl(String url, Summary order) {
        URI target = URI.create(url);
        if (!target.isAbsolute()) {
            if (site == null || !url.startsWith("/") || target.getRawAuthority() != null) return null;
            target = site.resolve(target);
        }
        if (!"https".equalsIgnoreCase(target.getScheme()) || target.getHost() == null || target.getUserInfo() != null) {
            return null;
        }
        if (site != null && site.getHost().equalsIgnoreCase(target.getHost())) {
            String path = target.normalize().getPath().replaceAll("/+$", "");
            if (path.equals("/chinh-sach-giao-hang") && !order.publishedPolicies().contains(Kind.SHIPPING)
                    || path.equals("/chinh-sach-doi-tra") && !order.publishedPolicies().contains(Kind.RETURNS)
                    || !order.shop().isOrderingOpen() && (path.equals("/cart") || path.equals("/checkout"))) {
                return null;
            }
        }
        return target;
    }

    private static void addLink(Map<String, Contact> links, String label, URI target) {
        String url = target.toASCIIString();
        links.putIfAbsent(url, new Contact(label, "", url));
    }

    private static String footerText(String heading, List<Contact> entries) {
        if (entries.isEmpty()) return "";
        return heading + "\n" + entries.stream().map(entry -> {
            String value = entry.value().isEmpty() ? entry.url() : entry.value();
            return entry.label() + " " + value;
        }).collect(Collectors.joining("\n")) + "\n";
    }

    private static String footerHtml(String heading, List<Contact> contacts) {
        if (contacts.isEmpty()) return "";
        StringBuilder html = new StringBuilder("<h2 style=\"font-size:14px;margin:13px 0 5px;color:#f4ca57\">")
                .append(escape(heading)).append("</h2>");
        for (Contact contact : contacts) {
            String label = escape(contact.label());
            String text = escape(contact.value());
            if (contact.url() != null) {
                String link = "<a style=\"color:#e8f2eb;overflow-wrap:anywhere\" href=\"" + escape(contact.url()) + "\">"
                        + (text.isEmpty() ? label : text) + "</a>";
                text = text.isEmpty() ? link : label + " " + link;
            } else {
                text = label + " " + text;
            }
            html.append("<p style=\"font-size:13px;line-height:1.6;margin:1px 0\">").append(text).append("</p>");
        }
        return html.toString();
    }

    private static String escape(String text) {
        return HtmlUtils.htmlEscape(text, "UTF-8");
    }

    private static URI httpsOrigin(String configured) {
        try {
            URI origin = URI.create(configured.strip());
            if ("https".equalsIgnoreCase(origin.getScheme()) && origin.getHost() != null && origin.getUserInfo() == null
                    && origin.getRawQuery() == null && origin.getRawFragment() == null
                    && (origin.getPath().isEmpty() || "/".equals(origin.getPath()))) {
                return origin;
            }
        } catch (IllegalArgumentException invalid) {
            // A missing or invalid public origin leaves instructions in place of a link.
        }
        return null;
    }
}
