package vn.homestore.api.order.api;

import vn.homestore.api.order.api.PaymentReconciliationResponse.Row;
import vn.homestore.api.order.domain.OrderStatus;
import vn.homestore.api.order.domain.PaymentMethod;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.OutputStreamWriter;
import java.io.Writer;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;

final class PaymentReconciliationWorkbook {
    private static final String SHEET_NS = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
    private static final String REL_NS = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
    private static final DateTimeFormatter DATE = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");
    private static final ZoneId SHOP_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    private PaymentReconciliationWorkbook() {}

    static byte[] write(List<Row> rows) throws IOException {
        var buffer = new ByteArrayOutputStream();
        try (var zip = new ZipOutputStream(buffer, StandardCharsets.UTF_8)) {
            part(zip, "[Content_Types].xml", """
                    <Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
                    <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
                    <Default Extension="xml" ContentType="application/xml"/>
                    <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
                    <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
                    </Types>
                    """);
            relationships(zip, "_rels/.rels", "officeDocument", "xl/workbook.xml");
            relationships(zip, "xl/_rels/workbook.xml.rels", "worksheet", "worksheets/sheet1.xml");
            part(zip, "xl/workbook.xml", """
                    <workbook xmlns="%s" xmlns:r="%s">
                    <sheets><sheet name="Đối soát" sheetId="1" r:id="rId1"/></sheets>
                    </workbook>
                    """.formatted(SHEET_NS, REL_NS));

            zip.putNextEntry(new ZipEntry("xl/worksheets/sheet1.xml"));
            Writer sheet = new OutputStreamWriter(zip, StandardCharsets.UTF_8);
            sheet.write("""
                    <worksheet xmlns="%s">
                    <sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
                    <cols><col min="1" max="13" width="23" customWidth="1"/><col min="14" max="14" width="32" customWidth="1"/>
                    <col min="15" max="16" width="24" customWidth="1"/></cols><sheetData>
                    """.formatted(SHEET_NS));
            row(sheet, 1, "Mã đơn", "Ngày đặt", "Phương thức", "Hãng giao", "Mã vận đơn", "Tổng đơn (₫)",
                    "Cần giữ sau hoàn (₫)", "Thực nhận trước hoàn (₫)", "Đã hoàn (₫)", "Thực giữ sau hoàn (₫)",
                    "Lệch (₫)", "Kết quả đối soát", "Thanh toán trên đơn", "Mã tham chiếu", "Người ghi", "Lúc ghi");
            int number = 2;
            for (Row item : rows) {
                row(sheet, number++, item.orderNumber(), DATE.format(item.createdAt()),
                        item.method() == PaymentMethod.COD ? "COD" : "Chuyển khoản", item.carrier(), item.trackingCode(),
                        item.orderTotal(), item.expectedNet(), item.received(), item.refunded(), item.actualNet(),
                        item.difference(), item.status().label(), switch (item.paymentStatus()) {
                            case PENDING -> item.method() == PaymentMethod.COD && item.orderStatus() == OrderStatus.DELIVERED
                                    ? "Chờ tiền COD" : "Chờ thanh toán";
                            case PAID -> item.method() == PaymentMethod.COD ? "Đã nhận tiền COD" : "Đã thanh toán";
                            case REFUNDED -> "Đã hoàn";
                            case FAILED -> "Thanh toán lỗi";
                        }, item.reference(), item.recordedBy(),
                        item.recordedAt() == null ? null : DATE.withZone(SHOP_ZONE).format(item.recordedAt()));
            }
            sheet.write("</sheetData><autoFilter ref=\"A1:P" + (number - 1) + "\"/></worksheet>");
            sheet.flush();
            zip.closeEntry();
        }
        return buffer.toByteArray();
    }

    private static void row(Writer sheet, int number, Object... values) throws IOException {
        sheet.write("<row r=\"" + number + "\">");
        for (int i = 0; i < values.length; i++) {
            Object value = values[i];
            if (value == null) continue;
            String cell = Character.toString('A' + i) + number;
            if (value instanceof BigDecimal amount) {
                sheet.write("<c r=\"" + cell + "\"><v>" + amount.stripTrailingZeros().toPlainString() + "</v></c>");
            } else {
                // Inline text keeps transaction references literal, including those that start with '='.
                sheet.write("<c r=\"" + cell + "\" t=\"inlineStr\"><is><t xml:space=\"preserve\">"
                        + escape(value.toString()) + "</t></is></c>");
            }
        }
        sheet.write("</row>");
    }

    private static String escape(String text) {
        return text.replaceAll("[^\\x{9}\\x{A}\\x{D}\\x{20}-\\x{D7FF}\\x{E000}-\\x{FFFD}\\x{10000}-\\x{10FFFF}]", "")
                .replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;");
    }

    private static void relationships(ZipOutputStream zip, String file, String type, String target) throws IOException {
        part(zip, file, """
                <Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
                <Relationship Id="rId1" Type="%s/%s" Target="%s"/>
                </Relationships>
                """.formatted(REL_NS, type, target));
    }

    private static void part(ZipOutputStream zip, String name, String contents) throws IOException {
        zip.putNextEntry(new ZipEntry(name));
        zip.write(contents.getBytes(StandardCharsets.UTF_8));
        zip.closeEntry();
    }
}
