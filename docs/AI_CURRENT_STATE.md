# AI_CURRENT_STATE

> **File dynamic.** Cập nhật mỗi khi có thay đổi quan trọng.
> Lần verify cuối: **2026-12-27**, trên working tree chưa commit (nền là `main` @ `40e367f`).

## 1. Milestone hiện tại

Dự án đang chuyển thành web bán hàng thật cho shop **Gia Dụng Trâm Anh**.
Thứ tự việc nằm ở [`KE_HOACH_PHAT_TRIEN.md`](KE_HOACH_PHAT_TRIEN.md). Giai đoạn 1 (sửa nền) đã xong;
giai đoạn 2 (trang khách kiểu "Làn đi chợ") xong trừ các trang chính sách chờ chủ shop; giai đoạn 3 đang làm: đã có đăng món, tải ảnh, danh sách hàng, đơn hàng, số liệu, danh mục, hãng, khách hàng, tài khoản người làm, nhật ký. Chưa có CI, chưa sẵn sàng production.

## 2. Kết quả validation — ĐO THẬT

> Mọi dòng dưới đây là kết quả chạy thật trong phiên audit này. Không suy đoán.

### 2.1 Backend

| Lệnh | Kết quả | Ghi chú |
|---|---|---|
| `.\mvnw.cmd -B -o test` | **411/411 PASS** (2026-12-27) | SQL Server Docker, database riêng `HomeStoreTestDb` |
| `infrastructure\bootstrap.ps1` | **PASS** trên máy trống và khi chạy lại | Tạo cả `HomeStoreDb` và `HomeStoreTestDb` |

### 2.2 Frontend

| Lệnh | Kết quả | Chi tiết |
|---|---|---|
| `npm run typecheck` | **PASS** | 2026-12-27 |
| `npm run build` | **PASS** | 2026-12-27 |
| `npm run lint` | **FAIL** | 8 errors, 3 warnings; đều có từ trước |
| `npm run format:check` | **NOT VERIFIED** | Chưa chạy |

Ngày 2026-12-24, thử bằng Edge thật ở 360, 390, 820 và 1440: đăng nhập, đăng món kèm 2 ảnh, tải lại trang giữa chừng, bấm Đăng ba lần, thêm loại,
đổi ảnh bìa, ẩn rồi hoàn lại, đăng xuất. Chưa thử trên điện thoại thật.

Trước đó, đã chạy thử bằng Edge thật ở 390×844 và 1440×900: giỏ hàng → đặt hàng → trang đơn → tra cứu bằng SĐT →
admin xác nhận, nhập phí ship, sửa sản phẩm, đổi giá, đổi tồn kho. Trang chủ, bảng danh mục, ô tìm kiếm thử thêm ở
360, 820 và 1100, trên cả bản dev và bản build: không tràn ngang, không chữ dưới 12px, không lỗi console.

### 2.3 Lỗi lint còn lại

9 lỗi cùng rule `react-hooks/set-state-in-effect` (gọi `setState` đồng bộ trong `useEffect`), 3 cảnh báo
biến không dùng. Chạy `npm run lint` để xem danh sách hiện tại.

### 2.4 Test backend

Toàn bộ là `@SpringBootTest` + MockMvc trên SQL Server thật; không có H2, Testcontainers hay Mockito.
`src/test/resources/config/application.yaml` trỏ test sang `HomeStoreTestDb`, nên dữ liệu của shop không ảnh hưởng
test và ngược lại. `OrderConcurrencyTests` dùng nhiều luồng thật nên không rollback được; nó tự xóa đúng các dòng nó tạo.

### 2.5 Test frontend

| Mục | Kết quả |
|---|---|
| File test trong `src/` | **0** |
| Test runner trong devDependencies | **KHÔNG** |
| Script `test` trong `package.json` | **KHÔNG** |

## 3. Đã xong (có bằng chứng code)

| # | Hạng mục | Bằng chứng | Test cover |
|---|---|---|---|
| 1 | Flyway foundation, 26 migration, tách credential | `db/migration/V1..V26`, `application.yaml:16-24` | — |
| 2 | Category phân cấp + chặn cycle | `CategoryService.validateNoCycle()` `:231-254` | `CategoryIntegrationTests` (16) |
| 3 | Brand + validate website URL | `BrandService.validateWebsiteUrl()` `:170-191` | `BrandIntegrationTests` (20) |
| 4 | Attribute + AttributeValue | `AttributeService` | `AttributeIntegrationTests` (24) |
| 5 | Product core + archive | `Product.archive()` `:89-95` | `ProductIntegrationTests` (17) |
| 6 | ProductAttribute assignment | `ProductAttributeService` | `ProductAttributeIntegrationTests` (44) |
| 7 | ProductVariant + pricing | `ProductVariantService.validatePricing()` `:184-201` | `ProductVariantIntegrationTests` (12) |
| 8 | ProductMedia + primary | `ProductMediaService.unsetExistingPrimaries()` `:135-141` | `ProductMediaIntegrationTests` (8) |
| 9 | Inventory đầy đủ CRUD + adjust | `InventoryService` | `InventoryIntegrationTests` (7) |
| 10 | Cart guest + merge user | `CartService.getOrCreateCartEntity()` `:67-94` | `CartIntegrationTests` (7) |
| 11 | Checkout trừ kho + tạo order | `OrderService.checkout()` `:60-132` | `OrderIntegrationTests` (3) |
| 12 | Session auth + CSRF | `SecurityConfig`, `AuthController` | `AuthIntegrationTests` (8) |
| 13 | Public storefront API | `ProductController`, `CategoryController`, `BrandController` | `PublicProductIntegrationTests` (4) |
| 14 | Admin API 9 nhóm | 9 `Admin*Controller` | — (chung các test trên) |
| 15 | Request correlation + problem+json | `RequestCorrelationFilter`, `GlobalExceptionHandler` | `FoundationTests` (6) |
| 16 | Frontend: 38 route build thành công | output `npm run build` | 0 |
| 17 | Frontend: typecheck sạch | `tsc --noEmit` exit 0 | 0 |
| 18 | Đăng, sửa, ẩn món và danh sách hàng cho chủ shop; tải ảnh | `catalog/goods/`, `catalog/media/application/ImageStorage.java`, `features/admin/goods/` | `GoodsIntegrationTests` (14) |
| 19 | Đơn hàng xếp theo việc cần làm, nhận đơn kèm phí ship, trả lại tiền | `OrderBoardRepository`, `OrderService.adminConfirmOrder()`, `features/admin/orders/components/{order-board,order-work,fee-form}.tsx` | `OrderIntegrationTests` (15) |
| 20 | Số liệu bán hàng theo tuần, tháng, năm; bán chạy; cần nhập thêm | `SalesService`, `SalesRepository`, `features/admin/sales/` | `SalesIntegrationTests` (6) |
| 21 | Banner hẹn ngày, ảnh riêng cho điện thoại, hiện trên trang chủ | `content/banner/`, `features/admin/banners/components/banner-*.tsx`, `features/banners/` | `BannerIntegrationTests` (7) |
| 22 | Tìm theo giá, sửa chữ gõ sai, món gần nhất, gợi ý theo món đã xem | `ShoppingQuery`, `ProductFinder`, `SpellingGuess`, `ProductSearchRepository.findNearest()`, `features/catalog/model/search-reading.ts` | `ShoppingQueryTests` (34), `ProductSearchIntegrationTests` (14) |
| 23 | Tin tức: hẹn ngày, tự tìm hashtag và món trong bài | `content/article/`, `features/admin/articles/`, `features/articles/`, `app/(storefront)/news/` | `ArticleReaderTests` (7), `ArticleIntegrationTests` (7) |
| 24 | 8 ảnh banner có sẵn | `public/anh-banner/`, `features/admin/banners/model/stock-pictures.ts` | — |
| 25 | Ảnh giữa bài, chuyên mục | `PictureText`, `ArticleTopic`, `features/admin/articles/components/body-editor.tsx` | `ArticleIntegrationTests` (9), `ArticleReaderTests` (8) |
| 26 | Thông tin shop, mã QR nhận tiền, công tắc đặt hàng | `shop/`, `features/admin/shop/`, `features/shop/`, `features/order/components/transfer-card.tsx` | `ShopSettingsIntegrationTests` (5), `OrderIntegrationTests` (17) |
| 27 | Đợt giảm giá, gợi ý hàng bán chậm, bài đăng Facebook | `catalog/promotion/`, `features/admin/promotions/`, `features/promotions/` | `PromotionIntegrationTests` (11), `ShoppingQueryTests` (42) |
| 28 | Phần cho Google và Facebook | `lib/seo.ts`, `app/{robots,sitemap}.ts`, `components/seo/json-ld.tsx`, `features/catalog/model/product-json-ld.ts` | — |
| 29 | Trang chi tiết món, thông số theo nhóm hàng, ảnh theo loại, lời cam kết | `catalog/goods/application/SpecService.java`, `features/product-detail/`, `features/admin/goods/components/{spec-fields,kind-photos,category-chips}.tsx` | `GoodsIntegrationTests` (19), `ShopSettingsIntegrationTests` |
| 30 | Mua ngay không qua giỏ | `OrderService.checkout()`, `CheckoutController`, `features/checkout/`, `features/cart/components/{buy-buttons,kind-picker}.tsx` | `OrderIntegrationTests` (19) |
| 31 | Trang chủ theo nhóm hàng, ảnh và banner danh mục, nút hỗ trợ | `components/home/`, `features/catalog/model/home-groups.ts`, `components/layout/support-button.tsx`, `features/admin/taxonomy/components/category-form.tsx` | `CategoryIntegrationTests` (19) |
| 32 | Trang chủ do máy chủ xếp: bật tắt và đổi thứ tự các phần, ghim nhóm, bán chạy theo ngưỡng, đếm lượt xem; banner lớn và banner đứng hai bên; menu danh mục hai cột | `content/home/`, `features/admin/home/`, `features/home/`, `components/home/{use-rail,best-sellers}`, `components/layout/category-menu.tsx` | `HomeIntegrationTests` (11), `BannerIntegrationTests` (7) |
| 33 | Ảnh WebP, trang tin kiểu tạp chí có tìm bài và đếm lượt đọc, form danh mục có ảnh, trang Hãng và Khách hàng cho điện thoại | `catalog/media/application/ImageStorage.java`, `content/article/application/NewsService.java`, `features/articles/`, `features/admin/{taxonomy,customers}/` | `NewsIntegrationTests` (7), `GoodsIntegrationTests` (21) |
| 34 | Tài khoản người làm, phân quyền theo phần, bắt đổi mật khẩu tạm, giới hạn đăng nhập sai, khóa có tác dụng ngay | `identity/application/StaffService.java`, `identity/security/{SecurityConfig,SignedInUser,ActiveAccountFilter,LoginLimiter}.java`, `features/admin/staff/`, `components/admin/admin-shell.tsx` | `StaffIntegrationTests` (52), `LoginLimiterTests` (3) |
| 35 | Nhật ký sửa giá, số lượng, hủy đơn, giảm giá; khách gộp theo số điện thoại | `shop/infrastructure/ShopChangeLog.java`, `order/infrastructure/BuyerRepository.java`, `features/admin/{changes,customers}/` | `ShopChangesAndBuyersTests` (7) |

## 4. Đang dở / chưa hoàn chỉnh

| # | Hạng mục | Trạng thái | Bằng chứng |
|---|---|---|---|
| 1 | `/admin` auth guard | **Chỉ client-side** | `admin-shell.tsx` ẩn nội dung khi không phải người của shop hoặc phần đó chưa được giao; dữ liệu do server chặn |
| 2 | `/admin/media` | **UI tĩnh, đã bỏ khỏi menu**; ảnh tải ngay ở trang đăng món | `app/admin/media/page.tsx:46,154` |
| 3 | `/admin/pricing` | **Bảng rỗng, đã bỏ khỏi menu** | `app/admin/pricing/page.tsx:27,37` |
| 4 | Forgot/reset password | **`setTimeout` giả** | `forgot-password/page.tsx:18`, `reset-password/page.tsx:32` |
| 5 | Admin payments | **localStorage, đã bỏ khỏi menu** | `admin-store-settings-form.tsx` không còn ai dùng |
| 5b | Banner bản cũ | **Không còn ai dùng** | `features/admin/banners/components/admin-banners-table.tsx`, `components/admin/content/banner-create-preview.tsx` |
| 6 | Wishlist/addresses | **localStorage** | `wishlist-context.tsx:26`, `customer-address-manager.tsx:38` |
| 7 | ~~`PUT /auth/profile`, `/auth/password`~~ | Đã mở | KI-02 |
| 8 | ~~Catalog fallback fixture~~ | **Đã bỏ**: API hỏng thì `/products` báo lỗi, rỗng thì báo chưa có món | `products/page.tsx` |
| 9 | `NEXT_PUBLIC_API_BASE_URL` | **Dead config + sai port** | `lib/config/index.ts:2` default `8080` vs thật `18080` |
| 11 | Component trang chủ, menu cũ | **Không còn ai dùng** | `components/home/{home-hero,category-discovery,featured-products,home-values,practical-product-discovery,editorial-feature,everyday-use-discovery}.tsx`, `layout/mobile-navigation.tsx`, `lib/config/{site-navigation,home-content}.ts`; từ 2026-12-24 thêm `features/catalog/components/{catalog-header,catalog-search,catalog-toolbar,product-card,product-media-placeholder}.tsx`, `features/catalog/{data/catalog-source,fixtures}`, `features/product-detail/components/{product-breadcrumb,product-detail-summary,related-products}.tsx`; phần quản trị cũ: `features/admin/products/`, `components/admin/products/`, `components/admin/commerce/order-flow.tsx`, `features/admin/orders/components/{admin-orders-table,admin-order-detail-container,admin-order-detail-view}.tsx` (`admin-order-api.ts` chỉ còn trang `/admin/payments` ngoài menu dùng) |
| 13 | Ảnh thừa | Ảnh đã tải mà không đăng, hoặc đã bỏ khỏi món, banner, **vẫn nằm trên đĩa** | `ImageStorage` chưa có việc dọn |
| 14 | `/admin/inventory`, `/admin/attributes` | Còn chạy nhưng **không có trong menu**: số lượng sửa ở trang món, thuộc tính chưa có chỗ gắn vào món | `admin-navigation.ts` |
| 12 | Nút Gọi shop, Nhắn Zalo, Messenger, nút hỗ trợ | **Ẩn** tới khi chủ shop điền số ở `/admin/shop` | `features/shop/data/public-shop.ts` |
| 10 | 5 lỗi lint `no-unused-vars` | **Chưa dọn** | Mục 2.3 |

## 5. Known issue (có ID + evidence)

| ID | Mức | Vấn đề | Evidence | Loại |
|---|---|---|---|---|
| ~~KI-01~~ | ĐÃ SỬA | Xem đơn chỉ bằng mã đơn. Nay cần đăng nhập đúng chủ đơn, hoặc `POST /orders/lookup` với mã đơn + SĐT | 2026-12-23, xem `AI_CHANGELOG.md` | — |
| ~~KI-02~~ | ĐÃ SỬA | `PUT /auth/profile`, `/auth/password` bị chặn. Nay `authenticated()` | 2026-12-23, xem `AI_CHANGELOG.md` | — |
| ~~KI-03~~ | ĐÃ SỬA | Mật khẩu admin trong source. Nay lấy từ `ADMIN_EMAIL`/`ADMIN_PASSWORD`, chỉ tạo lần đầu, không ghi đè | 2026-12-23, xem `AI_CHANGELOG.md` | — |
| **KI-04** | **TRUNG BÌNH** | Chưa có CI; test phải chạy tay và cần Docker | Mục 2.4 | PROCESS |
| ~~KI-05~~ | ĐÃ SỬA | Sai đường dẫn cập nhật biến thể | 2026-12-23, xem `AI_CHANGELOG.md` | — |
| ~~KI-06~~ | ĐÃ SỬA | Sai đường dẫn cập nhật tồn kho | 2026-12-23, xem `AI_CHANGELOG.md` | — |
| ~~KI-07~~ | ĐÃ SỬA | UI gửi `active` trong khi backend cần `status` | 2026-12-23, xem `AI_CHANGELOG.md` | — |
| ~~KI-08~~ | ĐÃ SỬA | Hủy đơn hoàn kho 2 lần. Nay `OrderStatus.canTransitionTo()` chặn | 2026-12-23, xem `AI_CHANGELOG.md` | — |
| **KI-09** | **TRUNG BÌNH** | `PublicProductAttributeQueryService` nuốt exception, trả list rỗng | `:58-60,105-107` | BUG |
| ~~KI-10~~ | ĐÃ SỬA | `listActiveProducts` tải toàn bảng variant. Nay chỉ đọc variant của trang đang xem | 2026-12-24, xem `AI_CHANGELOG.md` | — |
| **KI-11** | **TRUNG BÌNH** | `orders.*` enum không có CHECK constraint | `V13:14-16` | DATA |
| **KI-12** | **TRUNG BÌNH** | `CategoryService.isAncestryActive` gọi `findAll()` mỗi request | `:208-211` | PERF |
| **KI-13** | **TRUNG BÌNH** | Cookie không có `Secure`/`SameSite` | `CartController.java:116-120` | SECURITY |
| ~~KI-14~~ | ĐÃ SỬA | Email cá nhân tự lên `ADMIN`. Nay không còn | 2026-12-23, xem `AI_CHANGELOG.md` | — |
| **KI-15** | **TRUNG BÌNH** | Lint fail 8 errors | Mục 2.3 | QUALITY |
| **KI-16** | **TRUNG BÌNH** | Admin bị chặn sai status: gán thuộc tính trả 409, variant/media trả 400 | `ProductService.java:149` vs `ProductVariantService.java:178` | CONSISTENCY |
| **KI-17** | **THẤP** | `product_media.is_primary` không có unique partial index | `V11:8` | DATA |
| **KI-18** | **THẤP** | `carts.user_id` không unique ⇒ `findByUserId` có thể throw | `V12:15`, `CartRepository.java:10` | DATA |
| **KI-19** | **THẤP** | `inventory_items.sku` stale khi đổi SKU variant | `InventoryService.java:92` | DATA |
| **KI-20** | **THẤP** | `getAvailableQuantity` không xét `allowBackorder` | `InventoryItem.java:59-61` vs `:63-72` | CONSISTENCY |
| **KI-21** | **THẤP** | 5 timestamp dùng `now()` (giờ máy) thay vì `now(UTC)` | `Product.java:72`, `Order.java:132`, `Cart.java:42`… | DATA |
| **KI-22** | **THẤP** | `reserve()`/`release()` không có caller | Grep: chỉ tự tham chiếu | DEAD |
| ~~KI-23~~ | ĐÃ SỬA | Trang đơn hàng ngoài `(storefront)`. Nay đã nằm trong | 2026-12-23, xem `AI_CHANGELOG.md` | — |
| **KI-24** | **THẤP** | Token drift: `/dev/design-system` ghi hex khác `tokens.css` | `dev/design-system/page.tsx:35` vs `tokens.css:2` | DOC |
| **KI-25** | **THẤP** | `SlugNormalizer.java:20` có 2 `replace()` giống hệt nhau | `:20` | DEAD |
| **KI-26** | **THẤP** | `/dev/design-system` public, không guard | `dev/design-system/page.tsx:13` | SECURITY |
| **KI-27** | **TRUNG BÌNH** | Không giới hạn số lần gọi `/auth/register`, `/orders/lookup`, `/checkout`. Đăng nhập đã có giới hạn (2026-12-26) | `SecurityConfig` | SECURITY |
| **KI-30** | **THẤP** | `POST /admin/images` gửi sai kiểu (không phải multipart) trả 500 thay vì 4xx | `GlobalExceptionHandler` chưa có nhánh riêng | BUG |
| **KI-28** | **THẤP** | Hủy đơn của hàng cho đặt trước (`allowBackorder`) có thể cộng dư tồn kho | `InventoryItem.deduct()` chặn ở 0 nhưng hủy đơn cộng lại đủ số đặt | BUG |
| ~~KI-29~~ | ĐÃ SỬA | Tài khoản ngân hàng chỉ lưu `localStorage`. Nay ở `/admin/shop`, lưu trong database | 2026-12-24, xem `AI_CHANGELOG.md` | — |

Chi tiết security: [`AI_SECURITY.md`](AI_SECURITY.md) mục 5.

## 6. Technical debt

### 6.1 OBSERVED — xác nhận được bằng đọc code

| # | Vấn đề | Evidence |
|---|---|---|
| TD-1 | `cart/application/CartService` import 6 repo của 4 feature khác | `CartService.java:41-47` |
| TD-2 | `order/application/OrderService` import DTO của `cart` và `inventory` | `OrderService.java:11-12,16` |
| TD-3 | 3 controller đọc `UserAccountRepository` trực tiếp (logic trùng lặp) | `CartController.java:124`, `CheckoutController.java:61`, `OrderController.java:42` |
| TD-4 | `AdminCustomerService` N+1 query | `:36` trong `.stream().map()` |
| TD-5 | `PublicProductAttributeQueryService` đặt ở `infrastructure` nhưng trả DTO của `api` | `:6-8` import `catalog.product.api.*` |
| TD-6 | 2 phong cách timestamp (UTC vs local) cùng tồn tại | KI-21 |
| TD-7 | `cart.api.CartController` hằng số bị `order.api.CheckoutController` import | `CheckoutController.java:14` |
| TD-8 | `ProductService.getActiveProductOrThrow()` tên sai, không chặn `INACTIVE` | `:145-152` |
| TD-9 | `Product`/`ProductVariant`/`Order`/`Cart`/`CartItem`/`InventoryItem`/`ProductMedia`/`OrderItem` dùng **set timestamp trong constructor** thay vì `@PrePersist` | 8 entity |
| TD-10 | `ProductAttribute`/`ProductAttributeValue` import 4 annotation Spring Data Auditing **không dùng** | `ProductAttribute.java:4-6` |
| TD-11 | 3 bản `run-api.ps1` trùng nội dung | root, `homestore-api/`, `homestore-web/` |
| TD-12 | 4 dead export frontend | `admin-module-placeholder.tsx:12`, `settings-preview.tsx:60`, `product-editor.tsx:197`, `auth-preview-form.tsx:11` |
| TD-13 | `src/hooks/` và `src/types/` **rỗng** | — |
| TD-14 | `lib/config/index.ts` dead + sai port | `:2` |

### 6.2 SUSPECTED — nghi ngờ, chưa verify

| # | Nghi ngờ | Cần gì để verify |
|---|---|---|
| ~~SD-1~~ | Đã xác nhận là lỗi thật và đã sửa (bán lố món cuối) | `OrderConcurrencyTests` |
| SD-2 | `IncorrectResultSizeDataAccessException` khi user có 2 cart | Test tạo 2 cart cùng `user_id` |
| SD-3 | Thêm variant trùng SKU trong request song song ⇒ cả 2 pass `existsBySku` | Concurrent POST test |
| SD-4 | Thiếu index `(status, created_at)` trên `products` làm storefront chậm khi dữ liệu lớn | Benchmark với >10k sản phẩm |
| SD-5 | `products` không có index bắt đầu bằng `status` ⇒ sort file | `EXPLAIN` plan thật |
| SD-6 | `OrderService.checkout` trừ kho trước, tạo order sau — nếu insert order lỗi thì rollback đúng, nhưng nếu `attributes_json` lỗi thì order vẫn tạo với `null` | Test với attribute không serialize được |
| SD-7 | `product_media.url` không validate scheme ⇒ nếu render sai chỗ thì XSS | Kiểm tra cách render trong frontend |

## 7. Việc tiếp theo

Xem [`KE_HOACH_PHAT_TRIEN.md`](KE_HOACH_PHAT_TRIEN.md).

## 8. Câu hỏi mở — cần maintainer trả lời

| # | Câu hỏi | Tại sao quan trọng |
|---|---|---|
| ~~Q1~~ | Đã quyết: giữ, đọc từ biến môi trường, chỉ tạo lần đầu | — |
| Q2 | Giá trị `VNPAY`/`MOMO` trong `PaymentMethod` có dùng trong tương lai không? Nếu không, có nên bỏ? | Ảnh hưởng schema migration |
| ~~Q3~~ | Đã quyết: giỏ và đơn luôn dùng giá hiện tại; giá đổi thì khách phải xem lại | — |
| Q4 | Frontend dùng taxonomy tĩnh hay API category? Hiện cả hai cùng tồn tại. | Ảnh hưởng toàn bộ storefront |
| Q5 | `totalSpent` của khách hàng tính theo "đã đặt" hay "đã thanh toán"? | Ảnh hưởng `AdminCustomerService` |
| Q6 | Có kế hoạch bán multi-vendor không? Cần thêm cột `tenant_id`/`branch_id` sớm không? | Ảnh hưởng 23 bảng |
| Q7 | Có giữ `documents` cũ trong `docs/*.md` không, hay gộp/xoá? | Nhiều file đã lỗi thời (mục 9) |
| Q8 | Có deploy production không? Nếu có, hạ tầng ở đâu? | `DEPLOYMENT.md` chưa xác minh được |

## 9. Tài liệu cũ đã lỗi thời

Các file sau **mâu thuẫn với code**. Theo `PROMPT_TEMPLATE_AI_DOCS.md` mục 0.3, **code thắng** — sửa claim sai trong docs, không sửa code theo docs sai.

| File | Claim sai | Thực tế | Evidence |
|---|---|---|---|
| `HOW_TO_RUN.md:99-109` | 11 route storefront "được cam kết hoạt động" | Có route nhưng `/account/wishlist`, `/account/addresses` chỉ localStorage | `wishlist-context.tsx:26` |
| `HOW_TO_RUN.md:123-136` | 14 route admin hoạt động | `/admin/media`, `/admin/pricing` là stub | `admin/media/page.tsx:46` |
| `infrastructure/README.md` | Không nhắc `bootstrap.ps1` | Có `bootstrap.ps1` + `BOOTSTRAP.md` | `infrastructure/` |
| `docs/backend-architecture.md:41-43` | "Authentication implementation is **deferred**", "No JWT implementation", roles `CUSTOMER/STAFF/ADMIN` | Session auth **đã** implement; **không có** `STAFF` | `SecurityConfig.java`, `UserRole.java:3-6` |
| `docs/backend-architecture.md:65` | "CorsConfigurationSource implementation is deferred until a frontend requires cross-origin" | Grep `Cors` → **0 kết quả**; giải quyết bằng Next rewrite | `next.config.ts:8-15` |
| `docs/backend-architecture.md:71` | "Intended environments: local, test, production" | Chỉ **1** `application.yaml`, không profile | `src/main/resources/` |
| `docs/catalog-attributes.md:11` | "Attributes **not** associated with Products" | `ProductAttribute` **đã** tồn tại | `catalog/productattribute/` |
| `docs/catalog-attributes.md:26` | "AttributeValues can be **freely deleted**" | Bị chặn nếu đã gán cho product | `AttributeService.java:185-187` |
| `docs/catalog-product-core.md:13` | "ProductAttribute assignment and Media management **are deferred**" | Cả hai **đã** implement | `ProductAttributeService`, `ProductMediaService` |
| `docs/catalog-product-core.md:35` | "only Admin APIs are exposed… **no public storefront Product API**" | `ProductController` `/api/v1/products` **đã** có | `ProductController.java:11` |
| `docs/catalog-category.md:39` | "authorization roles will be enforced **in the security milestone**" | `hasRole("ADMIN")` **đã** có | `SecurityConfig.java:125` |
| `docs/frontend-foundation.md:39-40` | "HOME-FE-0 scope… **No business logic, commerce UI** implemented" | 38 route, 160 file TS/TSX, đã nối API | output `npm run build` |
| `docs/frontend-foundation.md:43-48` | Milestone FE-2..FE-5 liệt kê là tương lai | FE-1..FE-7 **đã** xong (theo git log) | `git log` 30 commit gần nhất |
| `docs/frontend-design-system.md:29-30` | "UI Font: **Geist**" | `Be_Vietnam_Pro` + `Lora` | `app/layout.tsx:2,7,14` |
| `docs/frontend-design-system.md:15-23` | Hex token `#F7F6F2`, `#23533C`… | `#f8faf7`, `#2f6b49`… | `src/styles/tokens.css:2-16` |
| `docs/frontend-catalog.md:22-25` | `CatalogItem` "Price, stock… **intentionally absent**" | Đã có `fetchPublicProducts` với giá | `catalog-api.ts:14` |
| `docs/frontend-global-layout.md:29` | "Search, Account, Cart remain **future destinations**" | `/cart`, `/login`, `/account/*` **đã** nối API | `features/cart/data/cart-api.ts` |
| `docs/frontend-product-detail.md:29-33` | PDP "contains no price, inventory, SKU, variant… cart action" | Có giá, tồn kho, add-to-cart | `product-detail/components/` |
| `homestore-web/README.md:19,21` | Nói `app/page.tsx`, font Geist | `src/app/page.tsx`, Be Vietnam Pro | `app/layout.tsx` |
| `homestore-api/HELP.md:12` | "Spring Boot **4.1.0**" | Đúng | `pom.xml:8` — **HELP.md chính xác**, HOW_TO_RUN sai |

## 10. Working tree hiện tại

Chạy `git status`; không chép danh sách vào đây vì sẽ cũ ngay.

## 11. Môi trường audit

| Thành phần | Phiên bản |
|---|---|
| OS | Windows |
| Java | OpenJDK **17.0.19** (Temurin) |
| Node.js | **v24.18.0** |
| npm | **11.16.0** |
| Docker CLI | **29.6.2** |
| Docker daemon | 29.8.1, chạy được (2026-12-23) |
| Maven | qua `mvnw.cmd` (wrapper) — `.mvn/wrapper/maven-wrapper.properties` |

Version dependency xác nhận từ m2 repo cache:

| Dependency | Version |
|---|---|
| `spring-boot-starter-parent` | 4.1.0 |
| `spring-security-core` | 7.1.0 |
| `flyway-core` | 12.4.0 |
| `mssql-jdbc` | 13.4.0.jre11 |
