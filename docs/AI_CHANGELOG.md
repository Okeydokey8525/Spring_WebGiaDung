# AI_CHANGELOG

## 2026-12-30 — Cột số lượng và liên kết trong thư đơn hàng

- Hai mẫu thư tách số lượng ra cột giữa. Chân thư có khối liên hệ và khối liên kết, dùng cài đặt công khai của shop và origin HTTPS cho đường dẫn nội bộ. Tài khoản hiển thị chữ cái đầu của họ tên, không phát sinh tệp hoặc cột ảnh đại diện.

## 2026-12-30 — Chi tiết đơn trong thư và thiết lập chân trang

- Email cho shop và khách thêm dòng hàng theo bản chụp lúc đặt, gồm biến thể, SKU, số lượng và đơn giá. Phần tổng hợp tách tiền hàng, giảm giá và phí giao chưa chốt. Thư dùng thông tin liên hệ công khai trong cài đặt shop.
- V47 lưu phần chân trang trong `shop_settings`. Admin có thể sửa giới thiệu, tiêu đề cột, Facebook, email hỗ trợ và liên kết bổ sung. Các chính sách chỉ được đưa vào thư khi đã công bố và có tên miền HTTPS.

## 2026-12-30 — Mẫu thư HTML cho đơn web

- V46 ghi thêm thư đã nhận đơn cho email khách nhập khi checkout, sau khi lưu đơn. Bật bằng `HOMESTORE_ORDER_CUSTOMER_EMAIL_ENABLED=true`. Hai mẫu riêng có bản HTML và văn bản UTF-8. Nút tra cứu hoặc mở quản trị chỉ hiện khi `HOMESTORE_SITE_URL` có origin HTTPS hợp lệ.

## 2026-12-30 — Báo đơn mới về Gmail đang gửi SMTP

- V45 cho phép thư đơn mới gửi về chính địa chỉ Gmail xác thực với SMTP, tách đích này khỏi tài khoản đăng nhập quản trị. Bật bằng `HOMESTORE_ORDER_NOTICE_SMTP_MAILBOX=true` và để trống `HOMESTORE_ORDER_NOTICE_RECIPIENT`. Đổi Gmail gửi thư cần đổi đồng thời tài khoản SMTP và địa chỉ gửi. Thư cũ chờ gửi chỉ được phát khi địa chỉ lúc tạo vẫn khớp cấu hình.

## 2026-12-30 — Báo đơn mới và xếp hạng lượt xem

- V44 ghi đơn web mới vào hàng đợi SMTP khi giao dịch checkout thành công. Đích mặc định là chủ shop đã xác minh. Có thể chọn email của tài khoản đã xác minh và có quyền Đơn hàng. Gửi lại checkout cùng mã chỉ dùng lại đơn và sự kiện đã tạo. Admin đọc số đơn web chờ xác nhận từ endpoint phân quyền Đơn hàng.
- Mục bảo mật có thao tác gửi thư thử tới chính email đã xác minh. Thư đơn mới có mã đơn và giờ, bỏ thông tin cá nhân khách. Hàng đợi dùng lại cơ chế gửi lại SMTP từ V43.
- `/api/v1/news/top` và ba kiểu sắp xếp lượt xem danh mục sản phẩm dùng hôm nay, 7 ngày hoặc 30 ngày theo giờ Việt Nam. Thêm ngưỡng ghi lượt đọc, lượt xem và bỏ lượt nhân viên. Trang chi tiết bài gọi bảng xếp hạng nhẹ. Trang chi tiết sản phẩm để phần món và tin liên quan tải riêng.

## 2026-12-30 — Thông báo email cho sự kiện khôi phục quản trị

- V43 thêm bằng chứng sở hữu email đăng nhập của tài khoản cửa hàng và hàng đợi email bền trong SQL. Hai mốc V42 phát sinh thư qua trigger. Đăng nhập bằng mã dự phòng ghi thư trong cùng giao dịch tiêu thụ mã.
- `/api/v1/auth/mfa/email` phục vụ mục xác minh email ở `/admin/security`. Mã xác minh hộp thư dùng riêng, hết hạn sau 10 phút và chỉ lưu bản băm trong phiên. Bắt đầu xác minh cần MFA gần đây. Chỉ dùng đúng email đã xác minh trước sự kiện.
- Trình gửi SMTP giữ giới hạn thời gian, cần STARTTLS cho máy chủ bên ngoài, đánh dấu sau khi relay nhận và gửi lại có giãn cách khi lỗi. Cấu hình và kiểm tra qua [hướng dẫn vận hành](KHOI_PHUC_TAI_KHOAN_QUAN_TRI.md).

## 2026-12-30 — Khôi phục MFA sau xác minh danh tính

- V42 ghi phê duyệt và hoàn tất vào `staff_mfa_reset`. `issue_staff_mfa_reset` dành cho người vận hành SQL, thu hồi mã còn hiệu lực và phiên cũ khi cấp mã mới. Mã dùng một lần trong 15 phút được trả riêng và chỉ lưu giá trị băm.
- Sau mật khẩu đúng, hai thao tác dưới `/api/v1/auth/login/mfa-reset` nhận mã đã phê duyệt và xác nhận TOTP mới. Kết quả thay khóa, cấp lại tám mã dự phòng và hoàn tất nhật ký cùng giao dịch. Người dùng đăng nhập lại bằng thiết bị mới.
- Màn `/admin/security` hiển thị mười lượt gần nhất của chính tài khoản. Người vận hành dùng [quy trình xác minh và cấp mã](KHOI_PHUC_TAI_KHOAN_QUAN_TRI.md).

## 2026-12-29 — Xác thực hai lớp cho tài khoản cửa hàng

- Chủ shop và nhân viên bật theo từng tài khoản tại `/admin/security`. API trả 202 sau mật khẩu nếu đã bật và chỉ tạo phiên đăng nhập sau bước xác thực mã.
- V41 lưu khóa TOTP đã mã hóa, bước mã đã dùng và giá trị băm của mã khôi phục. QR được tạo trong API và trả riêng cho phiên cài đặt. Ghi lại sự kiện cài và dùng mã khôi phục theo ID tài khoản, không ghi khóa hoặc mã.
- Mỗi bộ có tám mã khôi phục dùng một lần. Dùng một mã có thể cài điện thoại mới sau khi nhập lại mật khẩu. Cài lại thay khóa, cấp bộ mã mới và thu hồi phiên khác. Cấp lại mật khẩu tạm giữ lớp xác thực này.

## 2026-12-29 — Bảo vệ đơn hàng và thông tin nhận tiền

- Nâng Next.js lên 16.5.3 và Spring Boot lên 4.1.4. Kiểm tra lại phụ thuộc runtime bằng npm audit và OSV.
- V40 ràng buộc lần thử lại checkout với đúng tài khoản hoặc phiên khách, giữ tra cứu đơn cũ. Tra cứu khách trả bản đơn đã bỏ thông tin cá nhân. Thêm ngưỡng yêu cầu nội bộ và số đếm khi API chặn.
- Tách tải ảnh VietQR cho chủ shop, kiểm tra khả năng đọc và số tài khoản, phục vụ PNG đang dùng với `no-store`. Đổi thông tin nhận tiền cần mật khẩu hiện tại và ghi nhật ký.
- Bỏ màn giả lập gửi email và lưu cấu hình thanh toán trong trình duyệt. Bổ sung cấu hình mạng nội bộ, cookie và tiêu đề phản hồi. Rà thủ tục mở bán và các bước kiểm tra hosting thật trong `RA_SOAT_MO_BAN.md`.

## 2026-12-29 — Chuẩn bị dữ liệu và chính sách mở bán

- V39 thêm trạng thái ẩn bài viết. Bài ẩn còn trong admin và được loại khỏi chi tiết công khai, danh sách, tìm kiếm, gợi ý, xếp hạng và sitemap.
- Thêm hai chính sách giao hàng và đổi trả với nội dung nháp tách khỏi bản công bố. Chủ shop quản lý ở `/admin/shop/policies`. Trang khách, các liên kết và sitemap chỉ dùng bản đã công bố.
- Local tắt nhận đơn, ẩn 11 món mẫu (12 SKU) và 12 bài mang dòng “Bài mẫu để xem giao diện”.

## 2026-12-29 — Nhận và kiểm hàng hoàn sau giao thất bại

- Mục Hàng hoàn giữ các đơn đã báo giao thất bại đang chờ nhận hàng hoặc chờ kiểm. Giữ vận đơn để tra kiện hàng.
- V38 lưu người và giờ báo, nhận và kiểm, cùng số còn bán được và số hỏng theo dòng đơn. Chỉ nhập kho số còn bán được theo SKU gốc khi chốt và ghi riêng hàng thiếu.
- Đơn đã bàn giao đi qua luồng Hàng hoàn để đóng đơn, còn hủy trước bàn giao tiếp tục hoàn kho theo số lượng đơn.

## 2026-12-29 — Tách tiền hàng, tiền hoàn và doanh thu ròng

- Báo cáo Số liệu giữ tiền hàng sau giảm giá theo ngày đặt, tính tiền hoàn một phần hoặc toàn phần theo ngày chốt phiếu ở giờ Việt Nam. Doanh thu ròng bằng chênh lệch hai khoản và loại phí giao hàng.
- Dùng lại bảng phiếu đổi trả V34. Biểu đồ, bảng và so sánh kỳ dùng doanh thu ròng, có thể âm trong kỳ có tiền hoàn nhiều hơn tiền hàng.

## 2026-12-29 — Tách giao hàng và nhận tiền COD

- Xác nhận giao COD chỉ chuyển đơn sang Đã giao. Đối soát ghi số hãng đã chuyển và cập nhật thanh toán khi đủ, vẫn báo nhận thiếu hoặc thừa.
- Thêm bộ lọc Đã giao, chờ tiền COD. Phiếu đóng gói in lại sau giao hiện trạng thái chờ đối soát. Phiếu hoàn có thể kiểm hàng trước và chờ COD để chốt tiền.

## 2026-12-29 — Tạo đơn ngoài website

- Đơn hàng thêm màn lập đơn Điện thoại hoặc Zalo. Tìm SKU đang bán, nhập số lượng, chốt phí giao và chọn COD hoặc Chuyển khoản.
- V37 lưu nguồn đơn và mã gửi lại riêng cho admin. Đơn vào Chờ gửi, dùng cùng bảng đơn và dòng hàng với checkout web, đi qua kho, báo cáo và đối soát hiện có.

## 2026-12-29 — Nhập theo lô và kiểm kê

- Thêm quản lý nhà cung cấp, phiếu nhập có giá riêng theo SKU và tra giá theo lô. V36 giữ dữ liệu phiếu nhập cũ và lưu tên nhà cung cấp tại lần nhập.
- Kiểm kê có bước xem chênh lệch, kiểm lại tồn và số lượng giữ lúc xác nhận, lưu phiếu và ghi điều chỉnh qua sổ kho.

## 2026-12-29 — Đối soát COD và chuyển khoản

- Thêm màn tra theo mã đơn, lọc theo phương thức, ngày đặt và kết quả. Màn và tệp .xlsx dùng cùng phép tính số thực nhận sau hoàn và chênh lệch.
- Flyway V35 lưu số thực nhận lũy kế, mã tham chiếu, người và thời điểm ghi. Bản cập nhật mới giữ dấu vết của lần trước và kiểm tra phiên bản trước khi ghi.

## 2026-12-29 — Đổi trả theo món

- Thêm lập phiếu, kiểm hàng, đổi SKU, ghi hoàn một phần và hủy phiếu chờ kiểm trong chi tiết đơn đã giao.
- Flyway V34 thêm `order_returns` và `order_return_items`. Việc kiểm và đổi đi qua sổ kho hiện có trong cùng transaction với thao tác trên phiếu.

## 2026-12-29 — Nhãn ghim và giá đang chọn

- Đổi nhãn mở bản đồ thành “Ghim vị trí giao hàng”. Thanh mua trên điện thoại hiển thị giá và loại từ biến thể đang chọn.

## 2026-12-29 — Sửa luồng mua theo phản hồi rà giao diện

- Kết quả lọc thuộc tính tính giá và tồn theo biến thể khớp. Liên kết mở sẵn loại ưu tiên và nút mua dùng cùng nhóm loại.
- Giỏ giữ lựa chọn khi quay lại trong cùng tab và có thanh đặt hàng bám trên màn nhỏ.
- Kiểm tra và báo lỗi số điện thoại tại trường Người nhận trước khi gửi checkout.

## 2026-12-29 — Vận đơn và bàn giao

- Thêm danh sách Chờ gửi, chỉnh hãng và mã từng đơn, gán hãng cả lô, lưu vận đơn và xác nhận bàn giao tối đa 30 đơn.
- V33 lưu thông tin giao trên đơn và dùng mã đợt để mở lại phiếu. Thao tác bàn giao kiểm tra cả lô trước khi ghi.
- Phiếu nội bộ có chế độ in A4, đọc từ các đơn đã nhận bằng quyền xử lý đơn.

## 2026-12-29 — Bàn làm việc người bán

- Thêm kho theo SKU, dự tính nhập, xuất TSV, tra phiếu và cập nhật giá lô với kiểm tra giá cũ.
- Nâng khay việc cần xử lý, thêm nhắn tiếp và báo cáo từ khóa tổng hợp trong admin.
- Lưu nháp trang chủ trên máy chủ, lưu bố cục trước mỗi lần công bố, thêm xem trước bài viết và quyền tự chọn món trong bài.
- Thêm kiểm tra sitemap và dữ liệu Shopping từ hàng đang đăng. V32 bổ sung dữ liệu cho năm luồng.

## 2026-12-29 — Bộ lọc Nồi, Chảo và nhập thêm hàng

- Chuẩn bị thông số Nồi, Chảo bằng Flyway V30, hỗ trợ kích thước theo biến thể và tách lựa chọn loại bếp.
- Nhập lô ghép nhiều dòng thành một món mới, lưu ảnh, SKU, giá và tồn riêng cho từng loại.
- Thêm phiếu nhập cộng tồn theo SKU với nhật ký và khóa duy nhất chống cộng lặp trong Flyway V31.

## 2026-12-28 — Gợi ý Hot và món đã lưu

- Giữ mô hình một cửa hàng. Thêm gợi ý trước khi gõ, nhãn Hot từ lượt mở trang món trong 7 ngày và nút lưu ngay bên cạnh gợi ý.
- Flyway `V29__count_product_search_opens.sql` bổ sung tổng lượt mở từ kết quả tìm kiếm theo món/ngày. Không lưu từ khóa gốc, danh tính hoặc danh sách yêu thích vào sitemap.

## 2026-12-28 — Danh mục, nhập hàng và SEO

- Lọc thuộc tính từ dữ liệu SQL, hỗ trợ tổ hợp theo biến thể; mở rộng tìm kiếm theo mã SKU và thông số, lưu lịch sử cục bộ.
- Thêm nhập hàng loạt theo bảng Excel và tệp ảnh, lưu nháp cục bộ và xem trước trang chủ trong admin, thêm bộ lọc hộp thư.
- Bổ sung kỳ hôm nay và 30 ngày ở số liệu, xếp hạng lượt mở trang chi tiết. Thêm nguồn XML Google Merchant và giữ trang lọc tùy biến ngoài chỉ mục.

> Lịch sử thay đổi **dành cho AI tiếp quản**. KHÔNG ghi từng commit — Git đã làm việc đó.
> Chỉ ghi thay đổi ảnh hưởng kiến trúc / business rule / security / schema / tài liệu.
>
> **Cập nhật:** ghi entry mới **đầu file** mỗi khi thay đổi đáng kể.

---

## 2026-12-27 — Bản xem thử Gia Dụng Trâm Ank

- Trang danh sách lấy đúng một trang 12 món bằng `catalog-api.ts`, giữ bộ lọc trong URL. Cột lọc bám màn hình trên máy tính và mở trong hộp thoại trên điện thoại.
- `seed-storefront-preview.ps1` sao lưu và nạp qua API quản trị local. Có ba banner chính, hai banner bên, banner nhóm Dụng cụ, hai ảnh món và ba bài mẫu từ dữ liệu của shop. Mục lục bài dùng các dòng `##` hoặc `###` đứng riêng thành đoạn.
- Checkout nhận `cartItemIds` tùy chọn. Giao diện giỏ gửi danh sách đã tích. Đơn và tồn kho chỉ tính các dòng đó, chỉ xóa các dòng đã mua. `buyNow` vẫn dùng lối riêng. `V28` lưu tọa độ giao hàng khi khách ghim.
- `V27` thêm bảng `customer_feedback`. Khách đăng nhập gửi tin riêng hoặc hỏi về món. Đánh giá cần có đơn đã giao. Phần Khách hàng trong quản trị có quyền trả lời và duyệt hiển thị câu hỏi, đánh giá.
- Ghi nhớ đăng nhập dùng cookie Spring Security cho khách hàng khi họ chọn. `HOMESTORE_AUTH_REMEMBER_KEY` cho phép duy trì qua lần khởi động lại API.
- Trang món có thêm gợi ý từ các mã hàng trong giỏ, dùng bộ xếp hạng tương đồng hiện có. Hàng cũ đánh dấu đang ẩn trong phần quản trị trang chủ.

---

## 2026-12-27 — Hai chức vụ, trang "Hôm nay" đủ tình trạng đơn, bản bàn giao cho Codex

### Change

| Phần | Trước | Sau |
|---|---|---|
| Chức vụ trên giao diện | Bán hàng, Đăng hàng, Chủ shop | **Quản trị viên** (`ADMIN`) và **Bán hàng** (`STAFF`). Bán hàng mới thêm được tích sẵn đủ 8 phần, bỏ tích được từng phần |
| Trang `/admin` | 5 dòng đếm | Khối đơn hàng 6 tình trạng và 5 đơn cần làm trước; tiền hôm nay, 7 ngày, tháng này kèm biểu đồ; hàng hết, sắp hết, đang bán. Mỗi khối tự tải riêng |

Không đổi API, quyền hay database. Tệp mới: `features/admin/today/components/today-board.tsx`; bản cũ trong `features/admin/goods` đã bỏ.

### Quyết định đang hiệu lực

- Tài liệu cũ viết "chủ shop" khi nói về quyền thì hiểu là `ADMIN`, trên màn hình ghi "Quản trị viên".
- Chưa cài `claude-seo`: phần lớn bài kiểm tra cần web có địa chỉ công khai. Xem lại ở đợt 4, khi có tên miền.
- Giao Codex làm đợt 3C theo `docs/BAN_GIAO_CODEX.md`.

---

## 2026-12-26 — Tài khoản người làm, phân quyền, nhật ký, khách theo số điện thoại

### Change

| Phần | Trước | Sau |
|---|---|---|
| Vai trò | `CUSTOMER`, `ADMIN` | Thêm `STAFF`: chỉ mở được các phần chủ shop giao. 8 phần trong `StaffPart`, bảng `staff_parts` (V26) |
| Quyền `/api/v1/admin/**` | `hasRole("ADMIN")` cho tất cả | Mỗi phần một dòng `ownerOr(...)`; dòng cuối vẫn là `hasRole("ADMIN")` nên endpoint mới mặc định chỉ chủ shop gọi được |
| Thêm người quản trị | Sửa database | `/admin/staff`, API `/api/v1/admin/staff`. Web tạo mật khẩu tạm, chỉ hiện một lần, lần đầu đăng nhập phải đổi |
| Khóa tài khoản | Phiên đang mở vẫn dùng tiếp | `ActiveAccountFilter` đọc lại tài khoản ở mỗi request: khóa, đổi quyền, đổi mật khẩu có tác dụng ngay |
| Tự khóa mình | Được | Không khóa, không hạ quyền chính mình; luôn còn ít nhất một chủ shop đang hoạt động |
| Đăng nhập sai | Không giới hạn | Sai 5 lần với một email thì đợi 15 phút, trả 429 (`LoginLimiter`, giữ trong bộ nhớ) |
| Nhật ký | Không có | Bảng `shop_changes` (V26), `/admin/changes`: ai sửa giá, sửa số lượng, hủy đơn, đổi đợt giảm giá |
| Khách hàng | Chỉ tài khoản đăng ký, tải hết một lần | "Người đã mua" gộp đơn theo số điện thoại (`GET /api/v1/admin/customers/buyers`) và "Tài khoản trên web"; đều có tìm kiếm và chia trang |

### Quyết định đang hiệu lực

- Nhật ký chỉ ghi việc người của shop làm bằng tay. Khách mua, hủy đơn trả hàng về kho và món mới đăng không ghi vào mục số lượng.
- `shop_changes` giữ tên người làm và tên món tại lúc đó, nên đổi tên sau này nhật ký vẫn đọc được.
- Đơn do chủ shop, nhân viên đặt hộ không làm hiện email của họ ở "Người đã mua".
- `LoginLimiter` nằm trong bộ nhớ: khởi động lại API thì đếm lại từ đầu; chạy nhiều máy chủ thì phải chuyển vào database.
- Chức vụ chỉ là chữ ở giao diện (`features/admin/staff/model/staff-parts.ts`); máy chủ chỉ biết từng phần. Từ 2026-12-27 còn hai chức vụ, xem mục trên.

---

## 2026-12-25 — Ảnh WebP, trang tin kiểu tạp chí, form danh mục có ảnh

### Change

| Phần | Trước | Sau |
|---|---|---|
| Ảnh lưu trên máy chủ | 3 cỡ JPEG 1200/600/200 | 3 cỡ WebP, thêm một bản `-1200.jpg` để chia sẻ. Địa chỉ mới là `/media/<mã>-1200.webp`. Thư viện `com.github.usefulness:webp-imageio` 0.10.2 |
| Ảnh cũ | `.jpg` | Giữ nguyên tệp và địa chỉ trong database; lần đầu có người xin bản `.webp` thì `ImageStorage.find()` tự làm |
| Trang tin | Lưới bài, 2 nút sang trang | `GET /api/v1/news` trả sẵn chủ đề nóng, bài nổi bật, xem nhiều, bài mới, món được nhắc, khối chuyên mục; phần thiếu bài thì trống và web ẩn |
| Tìm bài | Không có | `GET /api/v1/articles?q=`, có dấu trước, không dấu sau |
| Lượt đọc bài | Không đếm | `POST /api/v1/articles/{slug}/views`, bảng `article_views` (V25) |
| Thêm, sửa danh mục | Ba màn khác nhau, ảnh ở màn riêng | Một form: tên, nhóm, ảnh, banner, thông số, ẩn hiện. `/admin/categories/new?trong=<id>`, `/admin/categories/{id}`. Bỏ `/admin/categories/pictures/{id}` và `[key]` |
| Hãng, Khách hàng | Bảng cho máy tính | Danh sách và form dùng được trên điện thoại |
| Câu báo lỗi danh mục, hãng | Tiếng Anh | Tiếng Việt, vì chủ shop đọc trực tiếp |

### Quyết định đang hiệu lực

- Hiển thị ảnh thì dùng `pictureAt()` (WebP). Facebook, dữ liệu cho Google và mã QR thì dùng `pictureToShare()` (JPEG).
- Sửa danh mục, hãng giữ nguyên `slug` dù đổi tên, để liên kết đã chia sẻ còn mở được.
- "Đọc nhiều nhất" là xếp hạng thật nên được trùng bài với khối khác; các khối còn lại tránh trùng.
- `LATEST_SIZE` (`NewsResponse`) và `PAGE_SIZE` (`public-articles.ts`) phải bằng nhau.

---

## 2026-12-25 — Trang chủ do máy chủ xếp, banner hai bên, menu danh mục mới

### Change

| Phần | Trước | Sau |
|---|---|---|
| Thứ tự trang chủ | Cố định trong `page.tsx` | `GET /api/v1/home`; bật tắt, đổi thứ tự ở `/admin/homepage` (`GET/PUT /api/v1/admin/home`), bảng `home_sections` (V24). Màn localStorage cũ đã bỏ |
| 6 khối nhóm hàng | Theo thứ tự danh mục | Tự xếp theo mua và xem 30 ngày; ghim hoặc không làm khối qua `home_groups` |
| Bán chạy | Chưa có | Tuần qua, tháng qua (7 và 30 ngày), chỉ hiện khi đủ `shop_settings.best_seller_minimum` món khác nhau |
| Lượt xem | Không đếm | `POST /api/v1/products/{slug}/views` cộng vào `product_views`; trình duyệt gửi một lần mỗi món mỗi ngày, admin không tính |
| Banner | Một hàng ngang, tối đa 3 | `banners.place`: tối đa 5 banner lớn trượt ở giữa, 2 banner đứng hai bên. Với `SIDE`, `wide_image_url` là ảnh đứng 3:4 |
| Danh mục nhanh | 8 ô, một dòng | 16 ô, hai dòng; điện thoại vuốt ngang |
| Khu giảm giá | Lưới 4 cột | Từ 4 món thì là hàng chạy có mũi tên |
| Menu danh mục | Một danh sách dài | Nhóm bên trái, loại đồ có ảnh bên phải |
| Người nhận | "Gửi tới": tên, địa chỉ | Đủ họ tên, điện thoại, địa chỉ, email, lời dặn ở đơn của shop |

### Quyết định đang hiệu lực

- Bán chạy chỉ tính đơn shop đã nhận và món còn hàng; không đủ món thì ẩn, không lấp bằng số giả.
- Lượt xem chỉ dùng để xếp khối, không hiện cho khách, không lưu người xem.
- Banner luôn đứng đầu trang, không nằm trong danh sách đổi thứ tự.
- Hàng tự chạy dùng chung `components/home/use-rail.ts`.

---

## 2026-12-24 — Trang chủ theo nhóm hàng, Mua ngay, nút hỗ trợ

### Change

| Phần | Trước | Sau |
|---|---|---|
| Thẻ món | Một nút thêm vào giỏ | Nút giỏ (ảnh bay vào giỏ) và nút "Mua ngay"; món nhiều loại thì hỏi loại trước |
| Mua ngay | Thêm vào giỏ rồi mở giỏ | Mở thẳng `/checkout?mua=&sl=`. `GET /api/v1/checkout/item` trả giá và số còn; `CheckoutRequest.buyNow` tạo đơn mà không đụng giỏ |
| Trang chủ | Ô nhóm hàng vẽ hình | 8 ô danh mục có ảnh, "Hôm nay nhà mình cần gì" có ảnh thật, 6 khối nhóm hàng, mỗi khối một banner |
| Ảnh danh mục | Chỉ `image_url` | Thêm `banner_url`, `banner_phone_url` (V23); `PUT /api/v1/admin/categories/{id}/pictures`, màn `/admin/categories/pictures/{id}` |
| Nút hỗ trợ | Nút gọi ở đầu trang | Thêm nút nổi mở ra Zalo, Gọi shop, Messenger; `shop_settings.messenger_url` (V23) |

### Quyết định đang hiệu lực

- Mua ngay khóa và trừ kho giống đặt từ giỏ, vẫn theo `checkoutKey` nên bấm nhiều lần chỉ ra một đơn.
- Ảnh danh mục: ảnh chủ shop chọn, rồi ảnh món mới nhất đang bán của danh mục, rồi ảnh của nhóm con đầu tiên.
- Mỗi khối chỉ một banner lớn; nút ghi "Xem tất cả", không kèm số món. Tối đa 6 khối, nhóm dưới 3 món không thành khối.
- Hàng món tự chạy thì dừng khi rê chuột, chạm, focus, và đứng yên khi người dùng bật giảm chuyển động.
- Shop chưa điền số hay trang Facebook thì nút hỗ trợ không hiện.
- Bỏ `features/cart/components/quick-add-button.tsx`, thay bằng `buy-buttons.tsx`.

---

## 2026-12-24 — Trang chi tiết món, thông số theo nhóm hàng, lời cam kết

### Change

| Phần | Trước | Sau |
|---|---|---|
| Thông số của món | Chỉ nhập được qua API thuộc tính | `SaveGoodsRequest.specs` (tối đa 20, `null` = giữ nguyên), `GoodsResponse.specs`; nhập ngay trong form đăng món |
| Thông số hỏi sẵn | — | Bảng `category_attributes` (V22); `GET/PUT /api/v1/admin/categories/{id}/specs`, `GET /api/v1/admin/categories/{id}/spec-suggestions` |
| Ảnh theo loại | Ảnh chỉ thuộc món | `SaveGoodsRequest.Kind.images`: chọn ảnh nào là của loại nào |
| Lời cam kết | — | `shop_settings.promises` (V22), tối đa 6 dòng, mỗi dòng 120 chữ; sửa ở `/admin/shop` |
| Trang chi tiết | Ảnh, giá, mô tả | Phóng to ảnh, đổi loại đổi cả ảnh, giá và địa chỉ (`?loai=`), 6 ô thông số và bảng đầy đủ, giới thiệu có mục lục, tin liên quan |
| Món tương tự | Theo danh mục của món | Theo nhóm lớn chứa món |
| Chọn danh mục khi đăng món | Một dãy nút phẳng | Hai bước: nhóm lớn, rồi nhóm con (`category-chips.tsx`) |
| Sửa danh mục ở quản trị | Luôn lỗi vì thiếu `sortOrder` | Đã sửa; giữ nguyên ảnh và phần SEO sẵn có |
| `content/article/domain/ArticleBody.java` | — | Chuyển thành `common/text/PictureText.java`, dùng chung cho bài viết và phần giới thiệu món |

### Quyết định đang hiệu lực

- Nhóm con chưa có thông số riêng thì dùng của nhóm cha. Giá trị ví dụ xếp theo: cùng nhóm con, nhóm họ hàng, rồi cả shop; không lấy từ món đã xóa.
- Thông số khớp theo tên, không theo slug: "Màu" và "Mẫu" cùng slug nhưng là hai thứ. Thuộc tính dùng để chia loại không sửa được ở bảng thông số.
- Khối thiếu dữ liệu (thông số, cam kết, giới thiệu, tin liên quan) thì ẩn; chỉ có mã hàng thì không hiện bảng thông số.
- Địa chỉ chuẩn cho Google không kèm `?loai=`. `?loai=` sai thì mở loại mặc định.
- Nút đăng khóa ngay từ lần bấm đầu bằng `useRef`, không đợi React vẽ lại.

---

## 2026-12-24 — Đợt giảm giá, Google và ảnh chia sẻ Facebook

### Change

| Phần | Trước | Sau |
|---|---|---|
| Giảm giá | Chỉ có giá cũ gạch ngang nhập tay (`compare_at_price`) | Bảng `promotions`, `promotion_prices` (V21), gói `catalog/promotion`; quản trị `/api/v1/admin/promotions` (GET, POST, PUT, DELETE, GET `/goods`, `/slow-goods`), khách `GET /api/v1/promotions`; trang `/admin/promotions` |
| Giá trả về cho khách | Đọc thẳng từ variant | `PriceService.offersToday()` cho trang món, giỏ, đặt hàng; hằng `OFFER` cho danh sách, lọc giá, sắp xếp, món tương tự |
| `GET /api/v1/products` | — | Thêm `discounted=true`, `sort=discount`; `priceRange` và variant có `discountPercent`, `discountEndsOn` |
| `minCompareAtPrice` | Giá cũ nhỏ nhất trong các loại | Giá cũ của đúng loại có giá thấp nhất |
| Ô tìm kiếm | — | Hiểu "đang giảm giá", "khuyến mãi", "sale", "giảm nhiều nhất"; không có thì ghi rõ (`NOT_DISCOUNTED`) |
| Banner | Mở tất cả, một danh mục, một món | Thêm mở trang hàng giảm giá (`banners.opens_discounts`) |
| Google, Facebook | Chỉ có tiêu đề | `lib/seo.ts`, `app/robots.ts`, `app/sitemap.ts`, dữ liệu có cấu trúc của món và bài, ảnh `public/chia-se.jpg` |

### Quyết định đang hiệu lực

- Giá thường không bao giờ bị ghi đè; đợt giảm hết ngày, bị dừng hay bị xóa thì giá tự về. Đơn đã đặt giữ giá lúc đặt.
- Một loại nằm trong nhiều đợt thì khách được giá thấp nhất. Giá đợt không thấp hơn giá thường thì coi như không giảm.
- Bắt buộc có ngày kết thúc. Web chỉ hiện số ngày còn lại thật, không đếm ngược theo giờ, không cửa sổ bật lên.
- Khu giảm giá ở trang chủ chỉ mang tên và hạn của đợt khi mọi món đang hiện đều thuộc đợt đó.
- Không chặn mức giảm; chỉ nhắc khi giảm hơn một nửa, vì dễ là gõ thiếu số 0. Phần pháp lý: `PHAP_LY_VAN_HANH.md`.
- Chưa đặt `HOMESTORE_SITE_URL` thì Google không được đọc web, để bản chạy thử không lọt lên tìm kiếm.

---

## 2026-12-24 — Thông tin shop, mã QR nhận tiền, công tắc đặt hàng, ảnh giữa bài

### Change

| Phần | Trước | Sau |
|---|---|---|
| Thông tin shop | Biến môi trường `HOMESTORE_SHOP_PHONE`, `HOMESTORE_SHOP_ZALO`; trang `/admin/settings` lưu localStorage | Bảng `shop_settings` (V20, đúng một dòng), bounded context mới `shop`; `GET /api/v1/shop`, `GET/PUT /api/v1/admin/shop`; trang `/admin/shop`. Hai biến môi trường đã bỏ; `/admin/settings` chuyển sang trang mới |
| Nhận chuyển khoản | Chỉ có lời nhắn chờ shop gọi | `OrderResponse.transferTo`: tài khoản và ảnh mã QR, chỉ có khi đơn chuyển khoản đã báo phí ship, chưa trả tiền, chưa hủy |
| Nhận đơn trên web | Luôn nhận | `PUT /api/v1/admin/shop/ordering`; tắt thì `checkout` trả 409, web ẩn giỏ và nút mua |
| Bài viết | Chữ và một ảnh đầu bài | Cột `articles.topic` (V19), `GET /api/v1/articles?topic=`; ảnh giữa bài |

### Quyết định đang hiệu lực

- `GET /api/v1/shop` không bao giờ trả tài khoản ngân hàng: khách chỉ thấy trong đơn của mình.
- Web mới cài thì **tắt** nhận đơn; database đã có đơn lúc chạy V20 thì giữ **bật**. Lý do: `PHAP_LY_VAN_HANH.md`.
- Giao diện không hỏi được `/shop` thì vẫn hiện giỏ hàng, vì máy chủ mới là nơi chặn đơn.
- Ảnh giữa bài là một dòng riêng trong `body`: `![chú thích](/media/<32 hex>-1200.jpg)`. `PictureText.java` (trước 2026-12-24 là `ArticleBody.java`) và `readBody()` ở frontend phải đọc giống nhau.
- Chuyên mục do máy đoán (`ArticleReader.topicOf`) chỉ là gợi ý; người viết đã chọn thì giữ nguyên.
- Ảnh mã QR không cắt và luôn hiện bản 1200.

---

## 2026-12-24 — Tìm theo giá, món tương tự, tin tức, ảnh banner có sẵn

### Change

| Phần | Trước | Sau |
|---|---|---|
| Ô tìm kiếm | Chỉ khớp chữ | `ShoppingQuery` tách khoảng giá, cách xếp, "còn hàng"; `ProductFinder` lần lượt thử đúng → sửa chữ gõ sai → hết hàng → giá khác → gần giống. `GET /api/v1/products` trả thêm `reading` |
| Món liên quan | `findRelated` | `ProductSearchRepository.findNearest()` (KNN, thêm độ giống chữ TF-IDF); trang món chia hai hàng "Món tương tự" và "Nhà mình có cần thêm?" |
| Gợi ý theo món đã xem | Không có | `GET /api/v1/products/suggestions?viewed=&size=`; khối "Có thể nhà mình cần", "Vừa xem" |
| Tin tức | Không có | Bảng `articles`, `article_tags` (V18), gói `content/article`; quản trị `/api/v1/admin/articles` (GET, POST, PUT, DELETE, POST `/preview`), khách `GET /api/v1/articles`, `/api/v1/articles/{slug}`; trang `/news` |
| Ảnh banner | Phải tự chụp | 8 ảnh có sẵn trong `homestore-web/public/anh-banner`, chọn bằng một lần bấm |

### Quyết định đang hiệu lực

- Không có món đúng thì vẫn đưa món gần nhất, nhưng luôn ghi rõ đó không phải kết quả đúng.
- Danh sách món đã xem chỉ nằm trên máy khách; máy chủ nhận để tính rồi bỏ, không lưu.
- Hashtag do máy tìm chỉ là gợi ý, người viết sửa được. Món dưới bài tính lại mỗi lần mở, nên hàng mới tự vào bài cũ.
- `published_on` ở tương lai là bài hẹn ngày. Không có trạng thái nháp.
- Ảnh có sẵn do Gemini tạo, chỉ để minh họa: không dùng làm ảnh của món hàng. Biểu tượng Gemini nằm ngoài phần đã cắt.
- Không gợi ý phí ship; mã QR nhận tiền do shop tự làm.

---

## 2026-12-24 — Banner hẹn ngày

### Change

| Phần | Trước | Sau |
|---|---|---|
| Banner | Lưu localStorage, khách không thấy | Bảng `banners` (V17), gói `content/banner`; quản trị `/api/v1/admin/banners` (GET, POST, PUT, DELETE), khách `GET /api/v1/banners` |
| Trang `/admin/banners` | Giao diện thử, bỏ khỏi menu | Đăng, sửa, gỡ thật; có lại trong menu |
| Trang chủ | Mở đầu bằng ô danh mục | Có banner tới ngày thì banner nằm trên cùng; không có thì như cũ |
| `preparePhoto()` | Chỉ thu nhỏ | Nhận thêm `{ ratio, position }` để cắt ảnh ngay trên điện thoại |
| Chữ ngày tháng | Nằm trong `sales-words.ts` | `lib/format-date.ts`, dùng chung |

### Quyết định đang hiệu lực

- Ảnh máy tính 5:2, ảnh điện thoại 4:3, cả hai bắt buộc ở máy chủ. Người đăng chỉ cần chọn một ảnh, form tự cắt ra cả hai và cho đổi riêng ảnh điện thoại.
- Câu trên banner là chữ thật, không nằm trong ảnh: đọc được trên màn hình nhỏ và Google đọc được.
- Banner chỉ mở trang trong web: tất cả các món, một danh mục hoặc một món. Không nhận địa chỉ tự gõ.
- Tính cả ngày đầu và ngày cuối, theo đồng hồ máy chủ. Trang chủ hiện tối đa 3 banner bắt đầu gần nhất; số 3 nằm ở `BannerService.MAX_SHOWING` và `banner-list.tsx`, phải khớp nhau.
- Banner không tự chạy.

---

## 2026-12-24 — Bảng số liệu bán hàng

### Change

| Phần | Trước | Sau |
|---|---|---|
| Số liệu bán hàng | Không có | `GET /api/v1/admin/sales?period=week\|month\|last-month\|year` (`SalesService`, `SalesRepository`), trang `/admin/sales` |
| Đọc nhiều món theo id | Không có | `GoodsListRepository.findByIds()`, cùng cách tính hết hàng, sắp hết với trang Hàng hóa |
| Ảnh nhỏ đầu dòng | Viết riêng trong danh sách đơn | `features/admin/goods/components/goods-thumb.tsx`, dùng chung |

### Quyết định đang hiệu lực

- Doanh thu là **tiền hàng** (`subtotal - discount_amount`), không gồm phí ship. Tính từ lúc shop nhận đơn (`CONFIRMED` trở đi), theo **ngày đặt**; đơn bị hủy thì tự rút khỏi số của ngày đó.
- Đơn `PENDING` chưa phải doanh thu, chỉ hiện riêng là "chờ gọi khách".
- So sánh với cùng số ngày của kỳ trước (1–24/12 so với 1–24/11), không so tháng đang dở với cả tháng.
- Ngày lấy theo đồng hồ máy chủ, cùng đồng hồ ghi `created_at`. Lên máy chủ thật phải đặt múi giờ Việt Nam, nếu không đơn buổi sáng sớm rơi sang ngày hôm trước.

---

## 2026-12-24 — Đơn hàng xếp theo việc cần làm

### Change

| Phần | Trước | Sau |
|---|---|---|
| Danh sách đơn quản trị | Bảng theo trạng thái, mới nhất trước | `GET /api/v1/admin/orders/board?q&tab&page&size` (`OrderBoardRepository`): mục Cần làm gồm gọi khách, gửi hàng, trả lại tiền; đơn chờ lâu nhất trước |
| Nhận đơn | Lưu phí ship rồi đổi trạng thái, hai lời gọi | `PUT /api/v1/admin/orders/{id}/confirm` lưu phí và nhận đơn cùng lúc; bấm lại với cùng phí thì không đổi gì |
| Cân nặng để tính ship | Không có | `GET /api/v1/admin/orders/{id}/weight`: tổng số gam và tên món chưa cân |
| Lỗi chuyển trạng thái | "từ CONFIRMED sang PENDING" | "Đơn này đã chuyển sang “đang giao”. Tải lại trang để xem." |
| Gọi API quản trị | Hàm riêng trong `goods-api.ts` | `adminRequest`, `AdminError` ở `features/admin/request.ts`, dùng chung |

### Quyết định đang hiệu lực

- Giao diện quản trị chỉ có 4 bước: gọi khách (`PENDING`), gửi hàng (`CONFIRMED`, `PROCESSING`), đang giao (`SHIPPED`), xong (`DELIVERED`). Màn mới không đặt `PROCESSING` nữa nhưng vẫn đọc được đơn cũ.
- Đơn `CANCELLED` mà `PAID` là việc phải làm: trả lại tiền, rồi chuyển `REFUNDED`. Cách chia nằm ở hai chỗ phải khớp nhau: `OrderBoardRepository` và `stageOf()` trong `order-words.ts`.
- Giao xong mà chưa trả tiền thì ghi luôn `PAID`. Hủy đơn và giao xong phải hỏi lại vì không quay lui được.
- Mục Cần làm tải 100 đơn mỗi lần, các mục khác 20: đơn chờ gửi không được khuất dưới đơn chờ gọi.

---

## 2026-12-24 — Đăng hàng trên điện thoại, tải ảnh thật

### Change

| Phần | Trước | Sau |
|---|---|---|
| Đăng, sửa món | Bốn lời gọi API nối nhau, hỏng giữa chừng để lại món dở; phải tự gõ slug, SKU | Một lời gọi `POST`/`PUT /api/v1/admin/goods` trong một transaction (`GoodsService`); slug, mã `TA-{id}-{n}` do máy đặt |
| Danh sách hàng quản trị | Bảng ID và slug | `GET /api/v1/admin/goods?q&tab&page&size`: ảnh, giá, số còn, số món từng mục, tìm không dấu |
| Ảnh | Dán địa chỉ ảnh nơi khác | `POST /api/v1/admin/images` lưu 3 cỡ JPEG 1200/600/200; khách xem ở `/media/<mã>-<cỡ>.jpg` |
| Danh mục khi đăng | Tự chọn | `GET /api/v1/admin/goods/category-suggestion?name=` đoán theo từ đầu của tên |
| Khung quản trị | Tiếng Anh lẫn tiếng Việt, 14 mục | Hôm nay, Đơn hàng, Đăng món, Hàng hóa; thanh dưới trên điện thoại. Chưa đăng nhập ADMIN thì chỉ thấy lời mời đăng nhập |
| Schema | V15 | V16: `products.weight_grams, length_cm, width_cm, height_cm` |

### Quyết định đang hiệu lực

- Ảnh tải lên luôn được giải mã rồi ghi lại (`ImageStorage`), không lưu tệp gốc: loại tệp giả ảnh và xóa nơi chụp trong EXIF. Trình duyệt thu nhỏ và xoay đúng chiều trước khi gửi (`prepare-photo.ts`), server không xoay.
- Thư mục ảnh: `homestore.media.directory` (biến `MEDIA_DIRECTORY`, mặc định `homestore-api/uploads`, đã bỏ qua trong Git). **Phải sao lưu cùng database.** Bỏ ảnh khỏi món chỉ gỡ liên kết, tệp vẫn còn vì đơn cũ còn hiện ảnh; chưa có việc dọn ảnh thừa.
- Giao diện lấy cỡ ảnh qua `pictureAt(url, 200 | 600 | 1200)` (`lib/picture-size.ts`); ảnh từ nơi khác giữ nguyên địa chỉ.
- Sửa số lượng gửi kèm số lúc mở trang (`quantitySeen`), server chỉ cộng trừ phần chênh nên không đè lên đơn vừa đặt.
- Trùng tên món thì trả 409; đây cũng là thứ chặn bấm Đăng hai lần.
- Đổi tên món không đổi slug, để link đã chia sẻ vẫn mở được.
- Trang quản trị chưa lưu được vào server không nằm trong menu (`admin-navigation.ts`). Làm xong trang nào mới thêm trang đó.

---

## 2026-12-24 — Trang danh sách và trang chi tiết

### Change

| Phần | Trước | Sau |
|---|---|---|
| Lọc, đếm, sắp xếp, tìm | Next tải 100 món đầu rồi tự lọc | `GET /api/v1/products?q&category&brand&minPrice&maxPrice&inStock&sort&page&size` (`ProductSearchRepository`) |
| Gợi ý khi gõ | Tải 100 món về trình duyệt | Hỏi API, có từ đồng nghĩa |
| Món liên quan | Fixture, không dùng | `GET /api/v1/products/{slug}/related?size=` |
| Danh mục | Không có số món | `CategoryTreeResponse.productCount` |
| API hỏng | Danh sách hiện sản phẩm giả, trang món báo 404 | Cả hai báo đang trục trặc, có nút tải lại; 404 chỉ khi shop không có món đó |
| Schema | V14 | V15: `IX_order_items_product` |

### Quyết định đang hiệu lực

- Mọi lựa chọn ở trang danh sách nằm trên địa chỉ trang; "Xem thêm" là link `?page=n` trả về từ đầu tới lượt n.
- Trên điện thoại, trang chi tiết thay thanh điều hướng dưới bằng thanh mua (`.thanh-mua` ẩn `.thanh-duoi` trong `globals.css`).
- "Vừa xem" chỉ lưu đường dẫn món trên máy khách (`localStorage`); tên, giá luôn đọc lại từ API.
- `cn()` không gộp class Tailwind trùng nhau: đổi màu phải truyền thuộc tính, đừng đè bằng class.

Backend 203/203 PASS. Quy tắc tính điểm: `AI_DOMAIN_RULES.md` mục 11.1.

---

## 2026-12-23 — Kiểu "Làn đi chợ": khung trang và trang chủ

### Change

| Phần | Trước | Sau |
|---|---|---|
| Tên khách thấy | HomeStore | Gia Dụng Trâm Anh (`SHOP_NAME` trong `lib/config/shop.ts`); hậu tố tiêu đề do `title.template` ở layout gốc thêm |
| Màu, chữ | Xanh nhạt, Lora | Token mới trong `tokens.css`; tên token giữ nguyên nên trang cũ đổi màu theo. `--font-editorial` là Phudu |
| Menu | Danh sách link cố định | `CategoryMenu` (`<dialog>`) đọc danh mục thật, mở từ đầu trang hoặc thanh dưới |
| Trang chủ | Sản phẩm giả từ fixture | Ô theo danh mục gốc, 5 món mới nhất từ API |
| Lọc theo danh mục | Slug thật bị coi là "tất cả" | Lọc theo slug, gồm cả danh mục con (`collectCategorySlugs`) |
| Tìm từ đầu trang | Gửi `?search=`, trang danh sách đọc `q` nên không lọc | Gửi `?q=`; so không dấu |

### Quyết định đang hiệu lực

- Danh mục gốc đặt tên theo việc trong nhà ("Vào bếp"), danh mục con là loại hàng ("Nồi", "Chảo").
- Ô lớn ở trang chủ là danh mục gốc có `sortOrder` nhỏ nhất.
- Chưa có số thì ẩn nút gọi và Zalo; ô "Gọi shop" ở thanh dưới thành "Đơn hàng".
- Nút "Thêm" ở trang chủ chỉ dành cho món có một phân loại; bấm mới hỏi API lấy mã, món nhiều phân loại hiện "Chọn loại".

---

## 2026-12-23 — Sửa nền trước khi làm giao diện shop

### Change

| Phần | Trước | Sau |
|---|---|---|
| Món cuối cùng | 2 khách cùng mua được 1 món | Khóa dòng tồn kho (`flush` + `refresh` với `PESSIMISTIC_WRITE`), chỉ 1 khách mua được |
| Bấm đặt hàng nhiều lần | Mỗi lần bấm một đơn | `checkoutKey` ⇒ trả lại đúng đơn đã tạo |
| Nhiều khách mới thêm giỏ cùng lúc | Deadlock, báo lỗi | `READ_COMMITTED_SNAPSHOT ON` trong `bootstrap.sql` |
| Trạng thái đơn | Đổi tự do | Chỉ đi tới; `DELIVERED`, `CANCELLED` là cuối |
| Xem đơn | Ai có mã cũng xem được | Chủ đơn đăng nhập, hoặc mã + SĐT |
| Email, quận/huyện | Bắt buộc | Không bắt buộc (V14) |
| Phí ship | Luôn 0, ghi "Miễn phí" | Shop nhập từng đơn; `shipping_fee_confirmed` phân biệt "chưa báo" với "miễn phí" |
| Giá trong giỏ | Giá lúc thêm vào giỏ | Giá hiện tại; lệch với giá khách đang thấy ⇒ 409 |
| Admin đầu tiên | Email, mật khẩu trong source | `ADMIN_EMAIL`, `ADMIN_PASSWORD` |
| Test | Chung database với shop | `HomeStoreTestDb` |
| Số tài khoản ngân hàng giả | Hiện cho khách | Bỏ; nối tài khoản thật ở giai đoạn quản trị |

### Files

`V14__checkout_reliability.sql`, module `order`, `cart`, `inventory`, `SecurityConfig`, `AdminAccountInitializer`,
`infrastructure/bootstrap.*`; frontend `features/order`, `features/checkout`, `features/admin/{orders,products,payments,inventory}`.

### Quyết định đang hiệu lực

- Không đổi sang NoSQL: đơn hàng, tồn kho, tiền cần transaction và khóa dòng.
- Khóa tồn kho luôn theo thứ tự `variantId` tăng dần để hai giỏ không khóa chéo nhau.
- Production cũng phải bật `READ_COMMITTED_SNAPSHOT`.

### Tests

Backend 190/190 PASS. Chi tiết ở `AI_CURRENT_STATE.md` mục 2.

---

## 2026-10-02 — Audit & xây dựng AI Knowledge Base

### Change

Audit toàn bộ repository từ source code thực tế, tạo hệ tài liệu 2 bộ (AI + người).
**Không sửa code, không sửa migration, không thêm dependency.**

### Reason

Tài liệu cũ trong `docs/` đã lỗi thời ở ~20 điểm (mục Verification bên dưới) và không có
bộ tài liệu nào cho AI agent. Theo `PROMPT_TEMPLATE_AI_DOCS.md`, cần audit trước khi viết.

### Files

**Tạo mới (17 file):**

| File | Mục đích |
|---|---|
| `AGENTS.md` | Entry point AI, index tới toàn bộ tài liệu |
| `docs/AI_PROJECT_CONTEXT.md` | Mục đích, phạm vi, module, data flow |
| `docs/AI_RULES.md` | Luật coding/arch/security/money/test + 17 NEVER |
| `docs/AI_ARCHITECTURE.md` | Tầng, dependency direction, boundary |
| `docs/AI_SECURITY.md` | Ma trận authorization, 13 nợ bảo mật |
| `docs/AI_DATABASE.md` | 15 bảng, 21 FK, 25 index, migration rule |
| `docs/AI_DOMAIN_RULES.md` | Business rule, vòng đời 9 thực thể |
| `docs/AI_CURRENT_STATE.md` | Trạng thái thật + 26 known issue |
| `docs/AI_WORKFLOW.md` | Quy trình trước/trong/sau khi sửa |
| `docs/AI_CHANGELOG.md` | File này |
| `docs/README.md` | Entry point người đọc |
| `docs/ONBOARDING.md` | Cấu trúc + bảng "sửa X thì mở file nào" |
| `docs/DEVELOPMENT.md` | Cài đặt, chạy, troubleshooting |
| `docs/ARCHITECTURE.md` | Mermaid diagram, giải thích |
| `docs/DOMAIN.md` | Nghiệp vị, state diagram |
| `docs/DATABASE.md` | Bảng theo nhóm nghiệp vụ |
| `docs/SECURITY.md` | Mô hình bảo mật + checklist |
| `docs/DEPLOYMENT.md` | Hạ tầng thật + phần chưa xác minh |

**Không sửa:** không file `.java`, `.ts`, `.tsx`, `.sql`, `.yaml`, `.json` nào bị đụng.

### Impact

- Không ảnh hưởng runtime.
- Tài liệu cũ trong `docs/*.md` **giữ nguyên** nhưng đã gắn nhãn mâu thuẫn trong
  `AI_CURRENT_STATE.md` mục 9 — chưa sửa nội dung vì cần quyết định của maintainer (xem Q7).

### Tests

| Lệnh | Kết quả |
|---|---|
| `.\mvnw.cmd -B -o test-compile` | **BUILD SUCCESS** |
| `npm run typecheck` | **exit 0** |
| `npm run build` | **exit 0** — 38 route |
| `npm run lint` | **FAIL** — 10 errors, 5 warnings |
| `.\mvnw.cmd test` | **NOT VERIFIED** — Docker daemon không chạy |

⇒ 176 backend integration test **chưa được chạy** trong phiên này.

### Verification

- Đếm file test: 14 file, 176 `@Test` (PowerShell `Select-String`).
- Đếm endpoint: **82** mapping annotation trên 18 controller.
- Đếm bảng: 15 `CREATE TABLE`, 21 FK, 25 index.
- Đối chiếu version dependency từ m2 repo cache: Spring Boot 4.1.0, Spring Security 7.1.0,
  Flyway 12.4.0, mssql-jdbc 13.4.0.jre11.

### Status

Completed

---

# Quyết định đang hiệu lực — ĐỪNG LẬT NGƯỢC

> Đây là các quyết định kiến trúc đã được chốt. AI mới **không** được "refactor cho đẹp"
> rồi phá chúng.

## D1 — Modular Monolith, package-by-feature

**Quyết định:** Backend là 1 deployable, chia theo business capability, 4 tầng
`api / application / domain / infrastructure`.

**Lý do:** tránh độ phức tạp vận hành của microservices; giữ boundary rõ.

**Không làm:** không tách service. Không bỏ tầng.

**Evidence:** `docs/backend-architecture.md:1-8`, cấu trúc package thực tế.

---

## D2 — Flyway là cơ chế migration DUY NHẤT

**Quyết định:** `classpath:db/migration`, đặt tên `V<n>__<desc>.sql`, bất biến sau khi apply.

**Lý do:** reproducibility + rollback an toàn.

**Không làm:**
- Không dùng `schema.sql` / `data.sql`.
- Không đặt `ddl-auto` ≠ `none`.
- Không bỏ `clean-disabled: true`.
- Không sửa file `V<n>` đã apply.

**Evidence:** `application.yaml:16-28`, `docs/database-migrations.md:41,35,38`.

---

## D3 — Tách credential runtime / migration

**Quyết định:** app chạy `homestore_app` (chỉ DML), Flyway chạy `homestore_migrator` (DDL).
Không tài khoản nào có `db_owner`.

**Lý do:** nguyên tắc đặc quyền tối thiểu — nếu app bị xâm nhập, kẻ tấn công không thể đổi schema.

**Evidence:** `application.yaml:11-20`, `docs/database-migrations.md:9-21`.

---

## D4 — Session cookie + CSRF, KHÔNG JWT

**Quyết định:** `SessionCreationPolicy.IF_REQUIRED`, `HttpSessionCsrfTokenRepository`,
`ChangeSessionIdAuthenticationStrategy` chống session fixation.

**Lý do:** web app cùng origin (Next.js rewrite proxy), không cần token stateless.

**Không làm:**
- Không chuyển sang JWT.
- Không tắt CSRF.
- Không bỏ `requireExplicitSave(true)` mà không sửa cả `AuthController`.

**Evidence:** `SecurityConfig.java:79-109`, `AuthController.java:71-84`.

---

## D5 — `anyRequest().denyAll()` là mặc định

**Quyết định:** endpoint không khai báo trong `authorizeHttpRequests` bị chặn.

**Lý do:** fail-closed an toàn.

**Hệ quả đã biết:** phải khai báo **mọi** endpoint. KI-02 là bug thật do quên.

**Evidence:** `SecurityConfig.java:127`.

---

## D6 — Frontend gọi backend qua Next.js rewrite (không CORS)

**Quyết định:** `/api/backend/:path*` → `${HOMESTORE_API_ORIGIN}/api/:path*`.

**Lý do:** giữ request **same-origin** ⇒ cookie session hoạt động không cần
`SameSite=None; Secure` và không cần cấu hình CORS ở backend.

**Không làm:** không bật `allowedOrigins("*")` (`docs/backend-architecture.md:64`).

**Evidence:** `next.config.ts:8-15`, Grep `Cors` trong backend → 0 kết quả.

---

## D7 — Lỗi trả RFC 9457 Problem Details

**Quyết định:** `application/problem+json`, mọi lỗi đi qua `GlobalExceptionHandler`
hoặc `ApiSecurityProblemWriter`. Gắn `requestId` từ MDC.

**Lý do:** chuẩn hoá contract lỗi, frontend parse được (`lib/auth/client.ts:51-100`).

**Không làm:** không tạo JSON lỗi riêng. Không envelope `{success, data}` cho success
(`docs/backend-architecture.md:32`).

**Evidence:** `application.yaml:7-9`, `GlobalExceptionHandler.java:29-143`.

---

## D8 — Không hard delete Product / ProductVariant

**Quyết định:** `DELETE` = archive (`status = ARCHIVED`, set `archived_at`).
Không có un-archive.

**Lý do:** `order_items` tham chiếu `products.id` và `product_variants.id` — xoá cứng phá lịch sử đơn.

**Evidence:** `Product.archive()` `:89-95`, `V5:20,24` `ON DELETE NO ACTION`.

---

## D9 — CHECK constraint cho MỌI cột enum

**Quyết định:** mỗi cột enum có `CHECK` constraint khớp giá trị Java.

**Lý do:** DB không được nhận giá trị ngoài danh sách.

**Vi phạm đã có:** `orders.order_status`, `orders.payment_status`, `orders.payment_method`
**không có** CHECK (KI-11). Sửa bằng `V14`.

**Evidence:** `V5:28`, `V7:12`, `V8:16`, `V11:16` (có) vs `V13:14-16` (không).

---

## D10 — Tiền tệ dùng `BigDecimal`, cột `DECIMAL(19,2)`

**Quyết định:** không `double`/`float`/`long`. So sánh bằng `compareTo`.

**Lý do:** chính xác số học tiền tệ.

**Evidence:** `ProductVariant.java:35-42`, `V9:2-5`.

---

## D11 — Kiểm tra invariant ở CẢ HAI tầng

**Quyết định:** business invariant có CHECK constraint **và** check ở tầng ứng dụng.

**Ví dụ đúng:** archive consistency (`V5:32-35` + `Product.archive()` `:89-95`),
pricing (`V9:9-11` + `ProductVariantService.validatePricing()` `:184-201`).

**Ví dụ sai (nợ):** `product_media.is_primary` chỉ check ở tầng ứng dụng (KI-17),
`product_variants` pricing ở Cả 2 nhưng `orders` enum ở 0 (KI-11).

---

## D12 — Migration sửa sai ⇒ viết migration MỚI

**Quyết định:** không bao giờ sửa file `V<n>` đã apply. Sai thì `V<n+1>`.

**Lý do:** Flyway checksum. Sửa file cũ ⇒ app không start với DB đã có dữ liệu.

**Version kế tiếp: 14.**

---

## D13 — Design token là nguồn duy nhất cho style

**Quyết định:** dùng `var(--color-*)`, `var(--radius-*)`, `var(--spacing-*)` từ
`src/styles/tokens.css`. Component lấy từ `components/ui/index.ts`.

**Lý do:** `docs/frontend-design-system.md:13,75` — tránh hardcode hex rải rác.

**Vi phạm đã có:** phần admin mới dùng Tailwind default (`bg-slate-900`, `bg-gray-50`),
`error.tsx`/`not-found.tsx` không dùng token, `/dev/design-system` ghi hex khác `tokens.css` (KI-24).

**Evidence:** `src/styles/tokens.css:2-39`, `docs/frontend-design-system.md:11-24`.

---

## D14 — Không giới thiệu state management / HTTP client mới

**Quyết định:** dùng React Context + `fetch` native. Không SWR/React Query/Zustand/Redux/axios.

**Lý do:** dependency tối thiểu. Đủ cho quy mô hiện tại.

**Không làm:** thêm dependency UI/state/HTTP mà không có entry trong file này.

**Evidence:** `package.json:14-29` chỉ 3 runtime dep.

---

## D15 — Test là integration test thật, cần SQL Server

**Quyết định:** `@SpringBootTest` + MockMvc + `@Transactional` (rollback).

**Lý do:** test hành vi end-to-end qua filter chain thật — bắt được lỗi security config
(mà `@WebMvcTest` standalone không bắt).

**Hệ quả đã biết:** test **không** chạy được nếu không có SQL Server (KI-04).
Chấp nhận đánh đổi này hiện tại; cần Docker + CI để khắc phục.

**Evidence:** `pom.xml:79-87` không có H2/Testcontainers; 14 file test đều `@SpringBootTest`.

---

## D16 — Admin account KHÔNG được hardcode

**Quyết định (ý định):** credential admin phải từ biến môi trường hoặc quy trình bootstrap riêng.

**Vi phạm cũ, đã sửa 2026-12-23:** `AdminAccountInitializer` từng hardcode email + mật khẩu,
ghi đè mỗi lần boot (KI-03, KI-14).

**Trạng thái:** quyết định **chưa được thực thi**. Cần maintainer quyết định hướng xử lý (Q1).

---

## D17 — Taxonomy storefront phải backend-driven khi lên production

**Quyết định (ý định):** danh mục hiển thị lấy từ API, không hardcode trong frontend.

**Lý do:** `docs/frontend-commerce-positioning.md:71-73`.

**Trạng thái:** storefront hiện dùng taxonomy tĩnh 10 nhóm + fallback fixture
(KI: 2 nguồn danh mục cùng tồn tại). Cần quyết định (Q4).
