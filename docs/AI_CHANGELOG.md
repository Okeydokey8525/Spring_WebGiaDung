# AI_CHANGELOG

> Lịch sử thay đổi **dành cho AI tiếp quản**. KHÔNG ghi từng commit — Git đã làm việc đó.
> Chỉ ghi thay đổi ảnh hưởng kiến trúc / business rule / security / schema / tài liệu.
>
> **Cập nhật:** ghi entry mới **đầu file** mỗi khi thay đổi đáng kể.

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
- Ảnh giữa bài là một dòng riêng trong `body`: `![chú thích](/media/<32 hex>-1200.jpg)`. `ArticleBody.java` và `readBody()` ở frontend phải đọc giống nhau.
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
