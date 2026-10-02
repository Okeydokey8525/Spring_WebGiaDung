# AI_CURRENT_STATE

> **File dynamic.** Cập nhật mỗi khi có thay đổi quan trọng.
> Lần verify cuối: **2026-10-02**. Branch: `main` @ `d7f5014`.

## 1. Milestone hiện tại

| Mục | Giá trị |
|---|---|
| Nhánh | `main` |
| HEAD | `d7f5014` — *"feat: implement full-stack e-commerce core features..."* |
| Trạng thái push | **sạch** — `main` khớp `origin/main` |
| Commit chưa push | **0** |
| Ngày verify | 2026-10-02 |
| Giai đoạn | **Tính năng cốt lõi đã chạy. Chưa có CI, chưa có test tự động, chưa sẵn sàng production.** |

## 2. Kết quả validation — ĐO THẬT

> Mọi dòng dưới đây là kết quả chạy thật trong phiên audit này. Không suy đoán.

### 2.1 Backend

| Lệnh | Kết quả | Ghi chú |
|---|---|---|
| `.\mvnw.cmd -B -o test-compile` | **BUILD SUCCESS** (exit 0) | Chạy offline (`-o`), không cần DB |
| `.\mvnw.cmd test` | **NOT VERIFIED** | Docker daemon **không chạy** — xem mục 2.4 |

Maven repo local dùng cho phiên audit: `C:\Users\leduc\AppData\Local\Temp\opencode\m2repo`

### 2.2 Frontend

| Lệnh | Kết quả | Chi tiết |
|---|---|---|
| `npm run typecheck` (`tsc --noEmit`) | **PASS** (exit 0) | Không output |
| `npm run build` | **PASS** (exit 0) | 38 route build thành công |
| `npm run lint` | **FAIL** (exit 1) | **10 errors, 5 warnings** |
| `npm run format:check` | **NOT VERIFIED** | Chưa chạy |

### 2.3 Chi tiết 15 lỗi lint

**10 errors** — tất cả cùng rule `react-hooks/set-state-in-effect`:

| File | Dòng |
|---|---|
| `src/components/layout/search-autocomplete.tsx` | 50 |
| `src/features/account/components/customer-address-manager.tsx` | 40 |
| `src/features/admin/banners/components/admin-banners-table.tsx` | 84 |
| `src/features/admin/banners/components/admin-homepage-sections-manager.tsx` | 62 |
| `src/features/admin/orders/components/admin-order-detail-container.tsx` | 36 |
| `src/features/admin/payments/components/admin-payments-manager.tsx` | 46 |
| `src/features/admin/attributes/components/admin-attributes-table.tsx` | 46 |
| `src/features/admin/taxonomy/components/admin-categories-table.tsx` | 41 |
| `src/features/admin/taxonomy/components/admin-brands-table.tsx` | 36 |
| `src/features/wishlist/context/wishlist-context.tsx` | 28 |

**5 warnings** — `@typescript-eslint/no-unused-vars`:

| File | Dòng | Biến |
|---|---|---|
| `src/features/admin/inventory/components/admin-inventory-table.tsx` | 20 | `adjustDelta`, `setAdjustDelta` |
| `src/features/admin/products/components/admin-product-editor-container.tsx` | 55 | `setCostPrice` |
| `src/features/admin/products/data/admin-product-api.ts` | 6 | `ADMIN_MEDIA_ROOT` |
| `src/features/catalog/components/catalog-filters.tsx` | 4 | `CatalogCategoryKey` |
| *(một warning nữa trong nhóm admin products)* | — | — |

> **Đánh giá:** `react-hooks/set-state-in-effect` là rule của React Compiler trong ESLint 9 +
> `eslint-config-next` 16.3. Lỗi **thực sự** — gọi `setState` đồng bộ trong `useEffect` gây cascading
> render. Không phải false positive của rule cũ.
>
> **Ưu tiên sửa:** `wishlist-context.tsx:28` và `admin-banners-table.tsx:84` — đọc `localStorage`
> trong effect là pattern sai, nên khởi tạo bằng lazy `useState(() => ...)`.

### 2.4 Test backend — 176 test, KHÔNG chạy được

| Mục | Kết quả |
|---|---|
| Số file test | **14** `.java` trong `homestore-api/src/test/java/vn/homestore/api/` |
| Tổng `@Test` | **176** (đếm bằng `Select-String -Pattern '@Test'`) |
| Test bị `@Disabled` | **0** |
| Framework | **100%** `@SpringBootTest` + MockMvc (`webAppContextSetup` + `springSecurity()`) |
| Có `@DataJpaTest`/`@WebMvcTest` | **KHÔNG** |
| Có Mockito | **KHÔNG** |
| Có `src/test/resources` | **KHÔNG** |
| Có profile test | **KHÔNG** — chỉ `application.yaml` |
| Có H2 / Testcontainers | **KHÔNG** — `pom.xml:80-86` chỉ `spring-boot-starter-test` + `spring-security-test` |

Phân bố:

| File | Số test |
|---|---|
| `ProductAttributeIntegrationTests.java` | 44 |
| `AttributeIntegrationTests.java` | 24 |
| `BrandIntegrationTests.java` | 20 |
| `ProductIntegrationTests.java` | 17 |
| `CategoryIntegrationTests.java` | 16 |
| `ProductVariantIntegrationTests.java` | 12 |
| `AuthIntegrationTests.java` | 8 |
| `InventoryIntegrationTests.java` | 7 |
| `CartIntegrationTests.java` | 7 |
| `ProductMediaIntegrationTests.java` | 8 |
| `PublicProductIntegrationTests.java` | 4 |
| `OrderIntegrationTests.java` | 3 |
| `FoundationTests.java` | 6 |
| `HomestoreApiApplicationTests.java` | 1 |
| **Tổng** | **176** |

**Lý do không chạy được:** Docker daemon không chạy.

```text
$ docker ps
failed to connect to the docker API at npipe:////./pipe/dockerDesktopLinuxEngine;
check if the path is correct and if the daemon is running
```

Mọi test `@SpringBootTest` sẽ nối SQL Server thật (`application.yaml:11-15` không có default cho
`DB_PASSWORD`) + chạy Flyway V1–V13. Không có đường chạy test **không cần DB**.

> **Đây là vấn đề kiến trúc test nghiêm trọng.** 176 test là con số tốt cho project nhỏ, nhưng
> **không tự động hóa được** vì phụ thuộc hạ tầng ngoài. Không có CI để chạy chúng.

### 2.5 Test frontend

| Mục | Kết quả |
|---|---|
| File test trong `src/` | **0** |
| Test runner trong devDependencies | **KHÔNG** |
| Script `test` trong `package.json` | **KHÔNG** |

## 3. Đã xong (có bằng chứng code)

| # | Hạng mục | Bằng chứng | Test cover |
|---|---|---|---|
| 1 | Flyway foundation, 13 migration, tách credential | `db/migration/V1..V13`, `application.yaml:16-24` | — |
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

## 4. Đang dở / chưa hoàn chỉnh

| # | Hạng mục | Trạng thái | Bằng chứng |
|---|---|---|---|
| 1 | `/admin` auth guard | **Chỉ client-side** | `app/admin/layout.tsx:13-19` không có server check |
| 2 | `/admin/media` upload | **UI tĩnh, input disabled** | `app/admin/media/page.tsx:46,154` |
| 3 | `/admin/pricing` | **Bảng rỗng, nút disabled** | `app/admin/pricing/page.tsx:27,37` |
| 4 | Forgot/reset password | **`setTimeout` giả** | `forgot-password/page.tsx:18`, `reset-password/page.tsx:32` |
| 5 | Admin banner/homepage/settings | **localStorage** | `admin-banners-table.tsx:80`, `admin-store-settings-form.tsx:44` |
| 6 | Wishlist/addresses | **localStorage** | `wishlist-context.tsx:26`, `customer-address-manager.tsx:38` |
| 7 | `PUT /auth/profile`, `/auth/password` | **Bị 403** (S2) | `SecurityConfig.java:127` |
| 8 | Catalog fallback fixture | **Vẫn dùng** khi API rỗng | `products/page.tsx:94-95` |
| 9 | `NEXT_PUBLIC_API_BASE_URL` | **Dead config + sai port** | `lib/config/index.ts:2` default `8080` vs thật `18080` |
| 10 | 5 lỗi lint `no-unused-vars` | **Chưa dọn** | Mục 2.3 |

## 5. Known issue (có ID + evidence)

| ID | Mức | Vấn đề | Evidence | Loại |
|---|---|---|---|---|
| **KI-01** | **CAO** | `GET /orders/{orderNumber}` permitAll, không check owner, order number đoán được | `SecurityConfig.java:124`, `OrderService.java:248-252` | SECURITY |
| **KI-02** | **CAO** | `PUT /auth/profile` + `/auth/password` bị `denyAll()` chặn ⇒ frontend gọi vào luôn lỗi | `SecurityConfig.java:127`, `AuthController.java:98,103` | FUNCTIONAL |
| **KI-03** | **CAO** | Mật khẩu admin hardcode, ghi đè mỗi lần boot | `AdminAccountInitializer.java:19,41,60` | SECURITY |
| **KI-04** | **CAO** | 176 test không chạy được không có Docker; không có CI | Mục 2.4 | PROCESS |
| **KI-05** | **TRUNG BÌNH** | Frontend gọi `/admin/variants/{id}` — **endpoint không tồn tại** ở backend | `admin-product-api.ts:259` vs `AdminProductVariantController.java:19` | CONTRACT |
| **KI-06** | **TRUNG BÌNH** | Frontend gọi `/admin/inventory/variant/{id}` (số ít) — backend dùng `/variants/{id}` | `admin-product-api.ts:289` vs `AdminInventoryController.java:30` | CONTRACT |
| **KI-07** | **TRUNG BÌNH** | `AdminProduct` TS interface khai `active`/`archived`, backend trả `status` | `admin-product-api.ts:18-19` vs `ProductResponse.java:16` | CONTRACT |
| **KI-08** | **TRUNG BÌNH** | Order không có state machine ⇒ hủy 2 lần hoàn kho 2 lần | `Order.java:136-144`, `OrderService.java:172-177` | BUG |
| **KI-09** | **TRUNG BÌNH** | `PublicProductAttributeQueryService` nuốt exception, trả list rỗng | `:58-60,105-107` | BUG |
| **KI-10** | **TRUNG BÌNH** | `PublicProductService.listActiveProducts` gọi `findAll()` toàn bảng variant | `:118` | PERF |
| **KI-11** | **TRUNG BÌNH** | `orders.*` enum không có CHECK constraint | `V13:14-16` | DATA |
| **KI-12** | **TRUNG BÌNH** | `CategoryService.isAncestryActive` gọi `findAll()` mỗi request | `:208-211` | PERF |
| **KI-13** | **TRUNG BÌNH** | Cookie không có `Secure`/`SameSite` | `CartController.java:116-120` | SECURITY |
| **KI-14** | **TRUNG BÌNH** | Email cá nhân hardcode, tự động lên `ADMIN` mỗi boot | `AdminAccountInitializer.java:18,58-63` | SECURITY |
| **KI-15** | **TRUNG BÌNH** | Lint fail 10 errors | Mục 2.3 | QUALITY |
| **KI-16** | **TRUNG BÌNH** | Admin bị chặn sai status: gán thuộc tính trả 409, variant/media trả 400 | `ProductService.java:149` vs `ProductVariantService.java:178` | CONSISTENCY |
| **KI-17** | **THẤP** | `product_media.is_primary` không có unique partial index | `V11:8` | DATA |
| **KI-18** | **THẤP** | `carts.user_id` không unique ⇒ `findByUserId` có thể throw | `V12:15`, `CartRepository.java:10` | DATA |
| **KI-19** | **THẤP** | `inventory_items.sku` stale khi đổi SKU variant | `InventoryService.java:92` | DATA |
| **KI-20** | **THẤP** | `getAvailableQuantity` không xét `allowBackorder` | `InventoryItem.java:59-61` vs `:63-72` | CONSISTENCY |
| **KI-21** | **THẤP** | 5 timestamp dùng `now()` (giờ máy) thay vì `now(UTC)` | `Product.java:72`, `Order.java:132`, `Cart.java:42`… | DATA |
| **KI-22** | **THẤP** | `reserve()`/`release()` không có caller | Grep: chỉ tự tham chiếu | DEAD |
| **KI-23** | **THẤP** | `/orders/[orderNumber]` ngoài `(storefront)` ⇒ mất header/footer | Đường dẫn file | UX |
| **KI-24** | **THẤP** | Token drift: `/dev/design-system` ghi hex khác `tokens.css` | `dev/design-system/page.tsx:35` vs `tokens.css:2` | DOC |
| **KI-25** | **THẤP** | `SlugNormalizer.java:20` có 2 `replace()` giống hệt nhau | `:20` | DEAD |
| **KI-26** | **THẤP** | `/dev/design-system` public, không guard | `dev/design-system/page.tsx:13` | SECURITY |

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
| TD-12 | 5 dead export frontend | `admin-module-placeholder.tsx:12`, `settings-preview.tsx:60`, `homepage-section-list.tsx:40`, `product-editor.tsx:197`, `auth-preview-form.tsx:11` |
| TD-13 | `src/hooks/` và `src/types/` **rỗng** | — |
| TD-14 | `lib/config/index.ts` dead + sai port | `:2` |

### 6.2 SUSPECTED — nghi ngờ, chưa verify

| # | Nghi ngờ | Cần gì để verify |
|---|---|---|
| SD-1 | Lost update tồn kho khi 2 checkout đồng thời | Concurrency test với SQL Server |
| SD-2 | `IncorrectResultSizeDataAccessException` khi user có 2 cart | Test tạo 2 cart cùng `user_id` |
| SD-3 | Thêm variant trùng SKU trong request song song ⇒ cả 2 pass `existsBySku` | Concurrent POST test |
| SD-4 | Thiếu index `(status, created_at)` trên `products` làm storefront chậm khi dữ liệu lớn | Benchmark với >10k sản phẩm |
| SD-5 | `products` không có index bắt đầu bằng `status` ⇒ sort file | `EXPLAIN` plan thật |
| SD-6 | `OrderService.checkout` trừ kho trước, tạo order sau — nếu insert order lỗi thì rollback đúng, nhưng nếu `attributes_json` lỗi thì order vẫn tạo với `null` | Test với attribute không serialize được |
| SD-7 | `product_media.url` không validate scheme ⇒ nếu render sai chỗ thì XSS | Kiểm tra cách render trong frontend |

## 7. Việc tiếp theo — đề xuất theo thứ tự

> Đây là **khuyến nghị**, không phải trạng thái. Maintainer quyết định.

| # | Việc | Lý do | Ước lượng |
|---|---|---|---|
| 1 | **Sửa KI-02** — thêm `authenticated()` cho `PUT /api/v1/auth/profile` + `/password` | Tính năng hỏng cho người dùng thật | S, 2 dòng |
| 2 | **Sửa KI-03/KI-14** — bỏ hardcode admin account khỏi source | Secret leak + không rotate được | M |
| 3 | **Thêm Docker + CI** để chạy 176 test | Không có cách verify thay đổi | M |
| 4 | **Sửa KI-01** — thêm ownership check cho `GET /orders/{orderNumber}` | Lộ PII khách hàng | M |
| 5 | **Sửa KI-05/06/07** — đồng bộ 3 contract lệch frontend↔backend | Admin UI gọi sai endpoint | M |
| 6 | **Sửa KI-08** — thêm state machine cho Order | Bug hoàn kho 2 lần | M + test |
| 7 | **Sửa KI-15** — 10 lỗi lint | Chặn CI nếu thêm lint step | S |
| 8 | **Thêm migration V14** — CHECK constraint cho `orders` enum (KI-11) | DB nhận giá trị lạ | S |
| 9 | **Sửa KI-09/10/12** — bỏ `findAll()` và nuốt exception | Chất lượng + hiệu năng | M |
| 10 | **Server-side guard cho `/admin`** | Defense in depth | S |

## 8. Câu hỏi mở — cần maintainer trả lời

| # | Câu hỏi | Tại sao quan trọng |
|---|---|---|
| Q1 | `AdminAccountInitializer` còn giữ hay bỏ? Nếu giữ, credential lấy từ biến môi trường thế nào? | Quyết định production security |
| Q2 | Giá trị `VNPAY`/`MOMO` trong `PaymentMethod` có dùng trong tương lai không? Nếu không, có nên bỏ? | Ảnh hưởng schema migration |
| Q3 | Cart lưu giá snapshot (C4 ở `AI_DOMAIN_RULES.md`) là **ý muốn** hay **sơ suất**? | Ảnh hưởng logic checkout |
| Q4 | Frontend dùng taxonomy tĩnh hay API category? Hiện cả hai cùng tồn tại. | Ảnh hưởng toàn bộ storefront |
| Q5 | `totalSpent` của khách hàng tính theo "đã đặt" hay "đã thanh toán"? | Ảnh hưởng `AdminCustomerService` |
| Q6 | Có kế hoạch bán multi-vendor không? Cần thêm cột `tenant_id`/`branch_id` sớm không? | Ảnh hưởng 15 bảng |
| Q7 | Có giữ `documents` cũ trong `docs/*.md` không, hay gộp/xoá? | Nhiều file đã lỗi thời (mục 9) |
| Q8 | Có deploy production không? Nếu có, hạ tầng ở đâu? | `DEPLOYMENT.md` chưa xác minh được |

## 9. Tài liệu cũ đã lỗi thời

Các file sau **mâu thuẫn với code**. Theo `PROMPT_TEMPLATE_AI_DOCS.md` mục 0.3, **code thắng** — sửa claim sai trong docs, không sửa code theo docs sai.

| File | Claim sai | Thực tế | Evidence |
|---|---|---|---|
| `HOW_TO_RUN.md:12` | "Spring Boot **3.4.3**" | **4.1.0** | `pom.xml:8`; m2 repo chỉ có `spring-boot-starter-parent/4.1.0` |
| `HOW_TO_RUN.md:116-117` | Công bố mật khẩu admin `Admin@123456` | Secret leak, ghi đè mỗi boot | KI-03 |
| `HOW_TO_RUN.md:99-109` | 11 route storefront "được cam kết hoạt động" | Có route nhưng `/account/wishlist`, `/account/addresses` chỉ localStorage | `wishlist-context.tsx:26` |
| `HOW_TO_RUN.md:123-136` | 14 route admin hoạt động | `/admin/media`, `/admin/pricing` là stub | `admin/media/page.tsx:46` |
| `infrastructure/BOOTSTRAP.md:10,35-36` | "Flyway migrations **V1-V6**" | **V1–V13** | `db/migration/` có 13 file |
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

`git status --short` (đo thật):

**14 file modified:**

| File |
|---|
| `HOW_TO_RUN.md` |
| `homestore-api/src/main/java/vn/homestore/api/identity/domain/UserAccount.java` |
| `homestore-web/src/app/(storefront)/forgot-password/page.tsx` |
| `homestore-web/src/app/(storefront)/reset-password/page.tsx` |
| `homestore-web/src/app/admin/products/new/page.tsx` |
| `homestore-web/src/components/account/account-shell.tsx` |
| `homestore-web/src/components/admin/admin-shell.tsx` |
| `homestore-web/src/components/admin/catalog/category-editor.tsx` |
| `homestore-web/src/components/admin/catalog/entity-create-preview.tsx` |
| `homestore-web/src/components/admin/content/banner-create-preview.tsx` |
| `homestore-web/src/components/auth/auth-field.tsx` |
| `homestore-web/src/components/auth/login-form.tsx` |
| `homestore-web/src/components/layout/site-header.tsx` |
| `homestore-web/src/features/admin/products/data/admin-product-api.ts` |

**9 file untracked:**

| File | Ghi chú |
|---|---|
| `docs/AI_WORK_OPTIMIZATION_RULE.md` | Tài liệu quy trình |
| `docs/PROMPT_TEMPLATE_AI_DOCS.md` | Template (nên xoá sau khi dùng) |
| `docs/nguyen-tac-lam-viec-dai.md` | Nguyên tắc làm việc |
| `homestore-api/run-web.ps1` | Trùng nội dung root (TD-11) |
| `homestore-api/src/main/java/vn/homestore/api/identity/infrastructure/AdminAccountInitializer.java` | **KI-03, KI-14** — chưa commit |
| `homestore-web/src/features/admin/products/components/admin-create-product-form.tsx` | |
| `run-all.ps1` | |
| `run-web.ps1` | |
| `AGENTS.md` + `docs/AI_*.md` + `docs/*.md` (bộ mới) | Tạo trong phiên audit này |

**1 thay đổi backend đáng chú ý:**

```diff
// UserAccount.java — thêm setter role
+    public void setRole(UserRole role) {
+        this.role = role;
+    }
```

Thêm để phục vụ `AdminAccountInitializer` (KI-03). Chưa có test nào cover hành vi nâng quyền này.

> **Không có file nào bị xoá** (`D`). Toàn bộ 14 file modified là công việc đang dở của developer.
> Không tự ý revert.

## 11. Môi trường audit

| Thành phần | Phiên bản |
|---|---|
| OS | Windows |
| Java | OpenJDK **17.0.19** (Temurin) |
| Node.js | **v24.18.0** |
| npm | **11.16.0** |
| Docker CLI | **29.6.2** |
| Docker daemon | **KHÔNG chạy** |
| Maven | qua `mvnw.cmd` (wrapper) — `.mvn/wrapper/maven-wrapper.properties` |

Version dependency xác nhận từ m2 repo cache:

| Dependency | Version |
|---|---|
| `spring-boot-starter-parent` | 4.1.0 |
| `spring-security-core` | 7.1.0 |
| `flyway-core` | 12.4.0 |
| `mssql-jdbc` | 13.4.0.jre11 |
