# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

`AGENTS.md` (import ở trên) là nguồn chính cho phiên bản, quy tắc bắt buộc, điều cấm và bản đồ `docs/`. File này chỉ bổ sung lệnh còn thiếu và những luồng phải đọc nhiều file mới thấy; không chép lại nội dung `AGENTS.md`.

## Lệnh bổ sung

Khởi tạo DB lần đầu. `bootstrap.ps1` tạo `HomeStoreDb`, `HomeStoreTestDb` và hai login SQL; chạy lại không mất dữ liệu:

```powershell
cd infrastructure
Copy-Item .env.example .env   # rồi thay mọi placeholder
docker compose up -d
.\bootstrap.ps1
```

Frontend cần `npm ci` trong `homestore-web` trước lần chạy đầu; thiếu `node_modules` thì `typecheck`/`lint`/`build` báo không tìm thấy lệnh, không phải lỗi code.

Chạy ứng dụng từ thư mục gốc: `.\run-api.ps1` (tự nạp `infrastructure/.env`), `.\run-web.ps1`, hoặc `.\run-all.ps1` cho cả hai.

Test backend cần SQL Server đang chạy và biến môi trường từ `.env`. Gọi `mvnw` trực tiếp thì phải tự nạp, vì `DB_PASSWORD` và `MIGRATION_DB_*` không có giá trị mặc định:

```powershell
cd homestore-api
Get-Content ..\infrastructure\.env | Where-Object { $_ -match '^\s*[^#\s].*=' } | ForEach-Object {
  $k, $v = $_ -split '=', 2; Set-Item "env:$($k.Trim())" $v.Trim()
}
.\mvnw.cmd test "-Dtest=OrderIntegrationTests"                                                             # một class
.\mvnw.cmd test "-Dtest=OrderIntegrationTests#shouldCheckoutSuccessfullyAndDeductStockAndClearCart"        # một method
```

Frontend chưa có test runner. Lint một file: `npx eslint src/path/to/file.tsx`; định dạng: `npm run format:check`.

## Kiến trúc xuyên nhiều file

**Hai đường frontend → backend.** Chọn theo nơi code chạy:
- Client Component gọi `/api/backend/v1/...` qua rewrite trong `next.config.ts`, kèm `credentials: 'include'`.
- Server Component gọi thẳng `${HOMESTORE_API_ORIGIN}/api/v1/...` trong module `server-only` (`lib/auth/server.ts`, `features/catalog/data/catalog-api.ts`) và phải tự chuyển tiếp cookie nếu cần đăng nhập.

Mỗi feature đặt lời gọi API trong `features/<tên>/data/*-api.ts`. Request ghi dữ liệu gọi `getCsrfToken()` từ `lib/auth/client.ts` trước, rồi gửi token bằng đúng `headerName` mà server trả về.

**Danh sách và tìm kiếm chạy ở server.** `ProductSearchRepository` (JDBC, SQL thuần) lo lọc, đếm, sắp xếp, tìm không dấu, từ đồng nghĩa và món gần nhất (`findNearest`). `ProductFinder` đứng trước nó: đọc giá trong câu tìm (`ShoppingQuery`), sửa chữ gõ sai, rồi mới nới dần khi không có món đúng; danh sách từ đồng nghĩa nằm ở `SearchTerm.SAME_GOODS`. Trang `/products` giữ mọi lựa chọn trên địa chỉ (`features/catalog/model/product-filter.ts`). `searchProducts()` trả `null` khi API hỏng (trang báo lỗi), `fetchPublicProductBySlug()` ném lỗi, còn các hàm đọc khác trong `catalog-api.ts` vẫn nuốt lỗi và trả rỗng nên menu, trang chủ chỉ ẩn khối.

**Đăng nhập.** `formLogin` bị tắt; `AuthController.login()` tự xác thực, đổi session và lưu `SecurityContext`. `/admin` chỉ được chặn ở client (`admin-shell.tsx`); lớp bảo vệ thật là các dòng `/api/v1/admin/**` trong `SecurityConfig`.

**Quyền của người làm.** `ADMIN` (trên màn hình ghi "Quản trị viên") làm được mọi việc. `STAFF` ("Bán hàng") chỉ mở được các phần quản trị viên giao (`StaffPart`, bảng `staff_parts`, quyền `PART_x`). Endpoint quản trị mới mặc định chỉ chủ shop gọi được; muốn giao cho nhân viên thì thêm dòng `ownerOr(...)` trong `SecurityConfig`, thêm dòng vào bảng quyền của `StaffIntegrationTests`, và đặt `part` cho mục menu trong `admin-navigation.ts`. `ActiveAccountFilter` đọc lại tài khoản ở mỗi request, nên khóa hay đổi quyền có tác dụng ngay. Còn mật khẩu tạm thì tài khoản không có quyền nào cho tới khi đổi.

**Nhật ký.** Chỗ nào cho người của shop sửa giá, số lượng, hủy đơn hoặc đổi đợt giảm giá thì phải ghi qua `ShopChangeLog`. Khách mua làm kho giảm thì không ghi.

**Giỏ hàng → đơn hàng.** Khách vãng lai được nhận diện bằng header `X-Cart-Token`, lưu ở `localStorage`. Khi đăng nhập, `CartService.getOrCreateCartEntity()` ưu tiên giỏ sẵn có của user; chỉ gắn giỏ khách vào tài khoản nếu user chưa có giỏ, **không** gộp sản phẩm của hai giỏ. `OrderService.checkout()` chạy trong một transaction: khóa giỏ → tìm đơn cùng `checkoutKey` → đọc giỏ → khóa và trừ kho theo thứ tự `variantId` → lưu order và snapshot từng item → xóa giỏ. Hủy đơn thì hoàn kho. "Mua ngay" không đi qua giỏ: nút mở `/checkout?mua=<variantId>&sl=<số lượng>`, trang hỏi giá ở `GET /api/v1/checkout/item`, lúc đặt gửi `buyNow` và máy chủ giữ nguyên giỏ của khách.

**Khóa tồn kho.** Mọi thay đổi kho phải đi qua `InventoryService.lockInventoryItem()` (`flush` rồi `refresh` với `PESSIMISTIC_WRITE`). Chỉ dùng truy vấn có khóa là chưa đủ: giỏ hàng đã nạp entity trước đó nên Hibernate giữ số lượng cũ.

**Giá bán và giảm giá.** Đợt giảm giá (`catalog/promotion`) giữ giá riêng theo từng loại hàng, không đụng `product_variants.price`; hết ngày thì giá tự về. Code Java lấy giá khách trả qua `PriceService.offersToday()`; danh sách và tìm kiếm tính bằng hằng `OFFER` trong `ProductSearchRepository`. Hai nơi phải cùng quy tắc: giá thấp nhất trong các đợt đang chạy, bỏ qua giá không thấp hơn giá thường.

**Trang chủ do máy chủ xếp.** `HomeService` (`content/home`) trả `GET /api/v1/home`: các phần đang bật theo thứ tự, tối đa 6 nhóm có khối riêng, hàng bán chạy tuần và tháng. Khối xếp theo lượt mua (nặng hơn) và lượt xem 30 ngày, ngày gần nặng hơn; nhóm ghim luôn trước, nhóm tự xếp cần từ 3 món. Bán chạy chỉ hiện khi đủ `best_seller_minimum` món khác nhau được đặt. `page.tsx` chỉ vẽ theo thứ tự nhận được; thêm một phần mới phải sửa enum `HomeSection`, seed migration, `features/home/data/home-api.ts` và `sectionWords` ở `/admin/homepage`. Nhóm không có khối nằm ở "Hôm nay nhà mình cần gì". Danh mục chưa có ảnh thì `CategoryService` mượn ảnh món mới nhất của nó, rồi tới nhóm con.

**Ảnh.** Trình duyệt cắt ảnh rồi gửi JPEG; `ImageStorage` lưu 3 cỡ WebP và một bản JPEG 1200. Hiển thị qua `pictureAt()`, chia sẻ ra ngoài (Facebook, Google, mã QR) qua `pictureToShare()`. Ảnh cũ có địa chỉ `.jpg` vẫn đúng: máy chủ tự làm bản WebP ở lần xem đầu.

**Trang tin do máy chủ xếp.** `NewsService` trả `GET /api/v1/news` cho trang đầu; khi khách tìm, lọc hoặc sang trang thì dùng `GET /api/v1/articles`.

**Phí ship.** `shippingFee = 0` chỉ là miễn phí khi `shippingFeeConfirmed = true`; nếu không thì shop chưa báo phí. Hiển thị qua `formatShippingFee()`.

**Thông tin shop.** Bảng `shop_settings` có đúng một dòng, sửa ở `/admin/shop`. `isOrderingOpen = false` thì `checkout()` trả 409 và web ẩn giỏ, nút mua (`useOrderingOpen()`). Tài khoản ngân hàng không có trong `GET /api/v1/shop`; khách chỉ thấy qua `OrderResponse.transferTo` của đơn chờ chuyển khoản.

**Google và Facebook.** Trang công khai mới dùng `pageInfo()` trong `lib/seo.ts`. Thiếu `HOMESTORE_SITE_URL` thì `robots.txt` chặn hết và mọi trang là `noindex`.

**Entity liên kết bằng ID thô** (`Long categoryId`), không dùng `@ManyToOne`. Service phải tự nạp dữ liệu liên quan theo lô (xem `OrderService.mapPageToResponse()`); đừng thêm quan hệ JPA chỉ để tránh một truy vấn.

**Hai tài khoản SQL.** App chạy bằng `homestore_app`, Flyway chạy bằng `homestore_migrator`. Lỗi quyền khi migrate thường nằm ở tài khoản thứ hai.

**Test dùng SQL Server thật** nhưng ở database riêng `HomeStoreTestDb` (`src/test/resources/config/application.yaml`), không có H2 hay Testcontainers. Class ghi dữ liệu dùng `@Transactional` để rollback; test mới cũng phải làm vậy. Ngoại lệ là `OrderConcurrencyTests`: nhiều luồng nên phải commit thật và tự dọn.

**Jackson 3.** Spring Boot 4 dùng `tools.jackson.*`, không phải `com.fasterxml.jackson.databind`.

## Cạm bẫy

- Việc tiếp theo và các quyết định của chủ dự án nằm ở `docs/KE_HOACH_PHAT_TRIEN.md`; đọc trước khi đề xuất tính năng.
- Không tự đặt chính sách, số khuyến mãi, số tài khoản hay số điện thoại trên giao diện; thiếu thì để trống.
- Nhiều màn hình chỉ là giao diện hoặc lưu `localStorage` (payments, wishlist, địa chỉ, media, pricing, quên mật khẩu). Xem mục 4 của `docs/AI_CURRENT_STATE.md` trước khi giả định đã có API.
- Lỗi đã biết có mã `KI-xx` ở mục 5 cùng file. Đối chiếu lại với code vì danh sách có thể cũ.
- Trước khi viết code Next.js, đọc `homestore-web/AGENTS.md`: bản này khác các bản cũ, tài liệu đúng nằm trong `node_modules/next/dist/docs/`.
