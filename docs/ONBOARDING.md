# ONBOARDING

> Đọc file này để làm quen codebase. Mục tiêu: **30 phút** để biết hệ thống ở đâu và sửa cái gì.

## 1. Dự án này làm gì

**HomeStore** — website bán đồ gia dụng và tiện ích hằng ngày. Một cửa hàng duy nhất bán sản phẩm
của chính cửa hàng, **không phải marketplace**: không seller, không hoa hồng, không đánh giá,
không voucher. Giao diện và thông báo lỗi nghiệp vụ dùng tiếng Việt.

Hệ thống gồm **2 ứng dụng độc lập**:

| Ứng dụng | Thư mục | Cổng | Công nghệ |
|---|---|---|---|
| Backend API | `homestore-api` | `18080` | Spring Boot 4.1 · Java 17 · SQL Server |
| Frontend web | `homestore-web` | `3000` | Next.js 16.3 · React 19 · Tailwind 4 |

Chúng nói chuyện qua HTTP. Không có message queue, không có cache, không có dịch vụ ngoài.

## 2. Bản đồ thư mục

```text
WEB_GIA_DUNG/
├── homestore-api/                    ← BACKEND
│   ├── pom.xml                       Build config (Maven) — nguồn sự thật về dependency
│   ├── mvnw.cmd                      Maven wrapper — luôn dùng file này, không cần cài Maven
│   ├── run-api.ps1                    Script chạy dev (nạp env từ infrastructure/.env)
│   ├── HELP.md                        Template Spring Initializr, chưa sửa — bỏ qua
│   └── src/
│       ├── main/
│       │   ├── java/vn/homestore/api/  148 file Java
│       │   │   ├── catalog/            ← 7 nhóm: category, brand, attribute, product,
│       │   │   │                          variant, media, productattribute
│       │   │   ├── identity/           ← đăng nhập, phân quyền, tài khoản
│       │   │   ├── inventory/          ← tồn kho
│       │   │   ├── cart/               ← giỏ hàng
│       │   │   ├── order/              ← đơn hàng, checkout
│       │   │   └── common/             ← code dùng chung
│       │   └── resources/
│       │       ├── application.yaml    ← config DUY NHẤT (29 dòng)
│       │       └── db/migration/       ← 15 file SQL V1…V15 — MỞ KHÔNG SỬA
│       └── test/java/…                18 file, 203 test (cần SQL Server)
│
├── homestore-web/                    ← FRONTEND
│   ├── package.json                  Build config — nguồn sự thật về script + dependency
│   ├── next.config.ts                ★ Chỉ có 1 thứ: rewrite proxy sang backend
│   ├── tsconfig.json                 Path alias @/* → ./src/*
│   ├── .env.example                  Chỉ 1 biến: HOMESTORE_API_ORIGIN
│   ├── README.md                     Template create-next-app, CHƯA cập nhật — bỏ qua
│   ├── CLAUDE.md                     1 dòng, trỏ tới AGENTS.md
│   └── src/
│       ├── app/                      38 route (App Router)
│       ├── components/               40 file dùng chung + UI primitives
│       ├── features/                 61 file — 8 vertical slice + admin
│       ├── lib/                      auth client/server, config, util
│       ├── styles/tokens.css         ★ Design token (không có file .ts trong này)
│       ├── hooks/                    Rỗng
│       └── types/                    Rỗng
│
├── infrastructure/                   ← HẠ TẦNG
│   ├── docker-compose.yml            Chỉ 1 service: SQL Server 2022
│   ├── .env / .env.example           Credential (KHÔNG commit file .env)
│   ├── bootstrap.ps1                 Tạo DB + 2 login SQL
│   ├── sql/bootstrap/bootstrap.sql   Dùng placeholder, không hardcode secret
│   └── README.md / BOOTSTRAP.md      Runbook
│
├── docs/                             ← Tài liệu (bạn đang ở đây)
├── AGENTS.md                         ★ Entry point cho AI agent
├── HOW_TO_RUN.md                     Hướng dẫn vận hành — có vài chỗ SAI, xem AI_CURRENT_STATE.md mục 9
├── task.md                           Checklist công việc đang dở
└── run-all.ps1 / run-web.ps1         Script chạy song song 2 tiến trình
```

### 3 ngôi sao — đọc file này trước tiên

| File | Tại sao quan trọng |
|---|---|
| `homestore-api/src/main/resources/application.yaml` | Toàn bộ config backend trong 29 dòng: port, datasource, Flyway, JPA |
| `homestore-web/next.config.ts` | Giải thích vì sao **không** cần CORS |
| `homestore-web/src/styles/tokens.css` | Toàn bộ design system trong 39 dòng |

## 3. Bảng "Tôi cần sửa X thì mở file nào"

### 3.1 Backend

| Muốn sửa | Mở file | Nhớ |
|---|---|---|
| Thêm / sửa endpoint | `<context>/api/<X>Controller.java` | **Phải** khai báo trong `SecurityConfig.java:110-127`, nếu không sẽ bị 403 |
| Sửa business rule | `<context>/application/<X>Service.java` | Giữ `@Transactional` |
| Thêm / đổi trạng thái | `<context>/domain/<X>.java` + enum | Enum ⇒ **thêm migration** sửa CHECK constraint |
| Thêm / sửa DB | `db/migration/V27__<ten>.sql` | Version kế tiếp là **27**. **Không** sửa V1–V26 |
| Đổi câu trả lời API | `<context>/api/<X>Response.java` | Kiểm tra frontend có đọc field đó không |
| Đổi phân quyền | `identity/security/SecurityConfig.java` | Thứ tự matcher quan trọng — cái nào khớp trước thắng |
| Thêm một phần giao cho nhân viên | `identity/domain/StaffPart.java`, migration sửa CHECK của `staff_parts`, `SecurityConfig.java` | Frontend: `lib/auth/types.ts`, `lib/config/admin-navigation.ts`, `features/admin/staff/model/staff-parts.ts` |
| Ghi thêm loại việc vào nhật ký | `shop/domain/ShopChangeKind.java`, `shop/infrastructure/ShopChangeLog.java`, migration sửa CHECK | Hiển thị ở `features/admin/changes/` |
| Đổi format lỗi | `common/error/GlobalExceptionHandler.java` | Phải trả `application/problem+json` |
| Đổi port / DB URL | `application.yaml` | Sửa cả frontend nếu đổi port |
| Đổi cách sinh slug | `common/text/SlugNormalizer.java` | Bỏ dấu tiếng Việt, dùng cho cả category/brand/product |
| Màn đăng món của chủ shop | `catalog/goods/application/GoodsService.java`; giao diện ở `features/admin/goods/` | Một lời gọi lưu cả món, loại, số lượng, ảnh |
| Cách hiểu câu tìm kiếm | `catalog/product/application/ShoppingQuery.java`, `ProductFinder.java` | Thêm câu thử vào `ShoppingQueryTests` |
| Giá khách trả, đợt giảm giá | `catalog/promotion/application/PriceService.java` **và** hằng `OFFER` trong `ProductSearchRepository.java` | Hai nơi phải cùng quy tắc; `PromotionIntegrationTests` so cả hai |
| Thông số hỏi sẵn khi đăng món, giá trị ví dụ | `catalog/goods/application/SpecService.java`, `catalog/goods/infrastructure/SpecRepository.java` | Danh sách theo nhóm sửa ở trang quản trị Danh mục |
| Ảnh giữa bài viết và phần giới thiệu món | `common/text/PictureText.java` **và** `readBody()` ở frontend | Hai nơi phải đọc giống nhau |
| Cách gợi ý hàng bán chậm | `catalog/promotion/infrastructure/PromotionGoodsRepository.java` | |
| Cách tìm hashtag, món, chuyên mục của bài | `content/article/application/ArticleReader.java` | Thêm câu thử vào `ArticleReaderTests` |
| Cách xếp trang tin | `content/article/application/NewsService.java`, `content/article/infrastructure/ArticleRankRepository.java` | Giao diện ở `features/articles/components/news-front.tsx` |
| Cỡ ảnh, độ nén, WebP | `catalog/media/application/ImageStorage.java` | Địa chỉ ảnh ở frontend lấy qua `lib/picture-size.ts` |
| Sửa trạng thái đơn hàng | `order/application/OrderService.java:167-184` | ⚠️ Chưa có state machine — xem `DOMAIN.md` mục 6 |

### 3.2 Frontend

| Muốn sửa | Mở file | Nhớ |
|---|---|---|
| Đổi API backend mà frontend gọi | `<feature>/data/<feature>-api.ts` | Prefix `/api/backend/v1/...` (client) hoặc `${HOMESTORE_API_ORIGIN}/api/v1/...` (server) |
| Số điện thoại, địa chỉ, mã QR, bật tắt nhận đơn | Không sửa code: trang `/admin/shop` | Giao diện đọc qua `features/shop/data/public-shop.ts` |
| Bật tắt, đổi thứ tự các phần ở trang chủ, ghim nhóm hàng, ngưỡng bán chạy | Không sửa code: trang `/admin/homepage` | Cách tính nằm ở `content/home/application/HomeService.java` |
| Thêm người làm, giao việc, khóa, cấp lại mật khẩu | Không sửa code: trang `/admin/staff` | Chỉ chủ shop mở được |
| Menu quản trị, mục nào cần quyền nào | `src/lib/config/admin-navigation.ts` | Chỉ là ẩn hiện; quyền thật ở `SecurityConfig.java` |
| 16 ô danh mục nhanh | `src/features/catalog/model/home-groups.ts` | Ảnh và banner của nhóm sửa ở trang quản trị Danh mục |
| Nút giỏ, Mua ngay trên thẻ món | `src/features/cart/components/buy-buttons.tsx` | Mua ngay mở `/checkout?mua=&sl=`, không thêm vào giỏ |
| Thêm ảnh banner có sẵn | `public/anh-banner/` và `features/admin/banners/model/stock-pictures.ts` | Hai tệp mỗi ảnh: máy tính 5:2, điện thoại 4:3 |
| Tiêu đề, mô tả, ảnh chia sẻ của trang | `src/lib/seo.ts` (`pageInfo()`) | Ảnh chung của shop: `public/chia-se.jpg`, 1200×630 |
| Thêm trang mới | `src/app/<group>/<route>/page.tsx` | Storefront → trong `(storefront)/` để có header/footer |
| Đổi giao diện | `src/styles/tokens.css` **trước**, rồi component | Không hardcode hex |
| Dùng nút/input/... | `src/components/ui/index.ts` | Đã có Button, Badge, Input, Container, Section, Surface |
| Sửa header/footer | `src/components/layout/` | |
| Thêm tính năng nghiệp vụ | `src/features/<ten>/` với `model/` + `data/` + `components/` | Theo đúng cấu trúc feature hiện có |
| Đổi chữ / màu / khoảng cách | `src/styles/tokens.css` | Không dùng `bg-gray-500` hay `#171A17` |
| Sửa design system xem mẫu | Mở `/dev/design-system` trong trình duyệt | Route dev, không index |

## 4. 4 nguyên tắc phải biết trước khi sửa

### 4.1 Migration đã apply là bất biến

`V1`…`V14` đã chạy trên database. Sửa bất kỳ file nào trong đó ⇒ ứng dụng **không khởi động được**
(Flyway so checksum). Sai thì viết `V14`.

Bảng đã tạo: `categories`, `brands`, `attributes`, `attribute_values`, `products`,
`product_attributes`, `product_attribute_values`, `user_accounts`, `product_variants`,
`variant_attribute_values`, `inventory_items`, `product_media`, `carts`, `cart_items`,
`orders`, `order_items`. Chi tiết: [`DATABASE.md`](DATABASE.md).

### 4.2 Endpoint không khai báo phân quyền ⇒ 403

`SecurityConfig.java:127` có `.anyRequest().denyAll()`. Đây là chủ ý (fail-closed), nhưng nghĩa là
**thêm endpoint mà quên khai báo thì nó sẽ bị chặn**.

Có 2 endpoint đang bị chặn oan: `PUT /api/v1/auth/profile` và `PUT /api/v1/auth/password`.
Đó là lý do trang "Thông tin tài khoản" không lưu được.

### 4.3 Không có dữ liệu mẫu

Database rỗng khi mới tạo. Toàn bộ danh mục, thương hiệu, sản phẩm phải nhập tay qua trang `/admin`.
Trang khách chỉ hiện sản phẩm thật từ API; database rỗng thì trang danh sách báo chưa có món.

### 4.4 Có công việc đang dở trên máy

`git status` hiện có **14 file đang sửa dở** và **9 file chưa commit** (xem
[`AI_CURRENT_STATE.md`](AI_CURRENT_STATE.md) mục 10). Trong đó có `AdminAccountInitializer.java` —
file đang tạo tài khoản admin mặc định.

**Đọc `git diff` trước khi sửa file đã có thay đổi. Không revert.**

## 5. Lệnh tra cứu nhanh

```powershell
# Tìm endpoint — xem file nào định nghĩa
rg "@GetMapping|@PostMapping|@PutMapping|@DeleteMapping" homestore-api/src/main/java

# Tìm endpoint cụ thể
rg "admin/inventory" homestore-api/src/main/java

# Tìm ai gọi hàm này
rg "getPublicCategoryTree" homestore-api/src

# Tìm dùng enum — để biết cần đổi gì khi thêm giá trị
rg "OrderStatus\." homestore-api/src

# Tìm trong frontend gọi API gì
rg "api/backend" homestore-web/src

# Tìm component dùng design token
rg "var\(--color-" homestore-web/src | Measure-Object -Line

# Tìm chỗ dùng màu hardcode (nên = 0 hoặc rất ít)
rg "#[0-9A-Fa-f]{6}" homestore-web/src/app

# Kiểm tra migration đã dùng đến đâu
ls homestore-api/src/main/resources/db/migration

# Xem thay đổi chưa commit
git status --short
git diff
```

## 6. 5 chỗ dễ sửa sai

### 6.1 Cùng tên, khác nghĩa

| Tên | Nghĩa |
|---|---|
| `products.status` | Trạng thái **hiển thị**: `DRAFT`, `ACTIVE`, `INACTIVE`, `ARCHIVED` |
| `product_variants.status` | Trạng thái **bán được** — phải `ACTIVE` mới thêm vào giỏ |
| `inventory_items` (status) | **Không lưu trong DB**, tính từ tồn kho còn lại |

Sản phẩm `ACTIVE` nhưng variant `INACTIVE` ⇒ khách không mua được.
Ngược lại variant `ACTIVE` mà product `INACTIVE` ⇒ cũng không mua được
(`CartService.java:111-120`).

### 6.2 `DELETE` không xoá hàng thật

`DELETE /api/v1/admin/products/{id}` ⇒ chuyển `status` sang `ARCHIVED`, **không** xoá khỏi DB
(`ProductService.java:125-135`). Sản phẩm đã có trong đơn hàng cũng vậy.

Tương tự với variant. Còn category / brand / attribute thì **xoá thật**, nhưng bị chặn nếu
đang được dùng.

### 6.3 Giá trong giỏ không tự cập nhật

Thêm vào giỏ lúc giá 100.000đ, admin tăng lên 150.000đ ⇒ checkout vẫn tính **100.000đ**
(`CartService.java:131` lưu giá tại thời điểm thêm).

Cần thêm lại sản phẩm vào giỏ mới nhận giá mới. **Đây có thể là chủ ý bảo vệ khách, hoặc có thể là
sơ suất** — xem câu hỏi Q3 trong [`AI_CURRENT_STATE.md`](AI_CURRENT_STATE.md).

### 6.4 Session dùng chung cho mọi request của một người

Đăng nhập lưu phiên trong cookie. Nên đăng nhập ở tab admin và tab storefront là **cùng một phiên**.
Không có cơ chế "chỉ đăng nhập ở khu vực admin".

### 6.5 `JAVA_*` chưa cài sẵn thì không chạy được backend

Cần JDK **17**. Nếu `java -version` không ra 17, backend không build được.

## 7. Những gì chưa có (đừng giả định có)

| Tính năng | Trạng thái thật |
|---|---|
| Thanh toán trực tuyến | Chưa có. Chọn `VNPAY`/`MOMO` cũng chỉ tạo đơn ở trạng thái `PENDING` |
| Phí vận chuyến, mã giảm giá | Chưa có — luôn bằng 0 |
| Upload ảnh thật | Chưa có — `/admin/media` chỉ hiển thị giao diện |
| Quên / đặt lại mật khẩu | Chưa có — form giả, không gửi email |
| Cài đặt thanh toán | Lưu trong localStorage của trình duyệt, **không** lưu server |
| Danh sách yêu thích, sổ địa chỉ | Cũng lưu localStorage |
| Dữ liệu mẫu | Không có. Fixtures trong code chỉ để dựng giao diện |
| Test frontend | Không có test nào |
| Chạy test tự động (CI) | Không có |
| Nhiều nhánh hàng / nhiều chủ cửa hàng | Không có — mô hình một cửa hàng |

## 8. Sau khi đọc xong

| Muốn làm gì tiếp | Đọc |
|---|---|
| Chạy dự án | [`DEVELOPMENT.md`](DEVELOPMENT.md) |
| Hiểu sâu kiến trúc | [`ARCHITECTURE.md`](ARCHITECTURE.md) |
| Hiểu nghiệp vụ | [`DOMAIN.md`](DOMAIN.md) |
| Nếu bạn là AI agent | [`../AGENTS.md`](../AGENTS.md) rồi [`AI_CURRENT_STATE.md`](AI_CURRENT_STATE.md) |
