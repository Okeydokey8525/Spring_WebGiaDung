# AI_PROJECT_CONTEXT

> Đặc tả chính xác cho AI agent. Mọi claim kèm `file:line`.
> Đọc [`AI_RULES.md`](AI_RULES.md) và [`AI_CURRENT_STATE.md`](AI_CURRENT_STATE.md) cùng file này.

## 1. Mục đích dự án

HomeStore là **website bán hàng đồ gia dụng**, một cửa hàng duy nhất bán đồ dùng gia đình và tiện ích
hằng ngày. Định vị rõ ràng là **KHÔNG phải marketplace** — không seller, không hoa hồng, không đánh giá,
không voucher (`docs/frontend-commerce-positioning.md:16-18`).

Bối cảnh: dự án dùng tiếng Việt cho toàn bộ UI và một phần message lỗi nghiệp vụ (VD
`AuthService.java:84` trả "Mật khẩu hiện tại không chính xác").

## 2. Phạm vi chức năng (ĐÃ CÓ trong code)

| Nhóm | Nội dung | Evidence |
|---|---|---|
| Catalog taxonomy | Category phân cấp (adjacency list), Brand phẳng, Attribute + AttributeValue | `catalog/category/`, `catalog/brand/`, `catalog/attribute/` |
| Product | Product core, variant + pricing, media, gán thuộc tính | `catalog/product/`, `catalog/variant/`, `catalog/media/`, `catalog/productattribute/` |
| Storefront API | List/chi tiết sản phẩm ACTIVE, cây category, brand active | `ProductController.java:11`, `CategoryController.java:13`, `BrandController.java:13` |
| Admin API | CRUD đầy đủ 7 nhóm catalog + inventory + order + customer | `api/Admin*Controller.java` (9 file) |
| Identity | Đăng ký, đăng nhập, session, profile, đổi mật khẩu, 2 role | `identity/api/AuthController.java:27` |
| Cart | Giỏ hàng guest qua cookie token, hợp nhất khi login | `CartController.java:25`, `CartService.java:67-94` |
| Order | Checkout, tra cứu đơn theo order number, lịch sử đơn, admin đổi trạng thái | `CheckoutController.java:20`, `OrderController.java:17` |
| Inventory | Tồn kho theo variant, reserve/release/deduct/adjust, cảnh báo tồn thấp | `InventoryService.java`, `AdminInventoryController.java:16` |

## 3. Phạm vi CHƯA có (không được giả định là có)

| Không có | Bằng chứng |
|---|---|
| Thanh toán thật (VNPay/MoMo) | `PaymentMethod.java:3-7` khai COD/BANK_TRANSFER/VNPAY/MOMO nhưng **không có** cổng thanh toán nào. `OrderService.java:90` luôn set `PaymentStatus.PENDING`. `/admin/payments` chỉ lưu localStorage (`admin-payments-manager.tsx:44`) |
| Phí vận chuyển / giảm giá | `OrderService.java:73-74` hardcode `shippingFee = 0`, `discountAmount = 0` |
| Upload file thật | `admin/media/page.tsx:46` input `disabled`; `product_media.url` là chuỗi do client gửi (`CreateProductMediaRequest`) |
| Wishlist server-side | `wishlist-context.tsx:26` localStorage |
| Địa chỉ server-side | `customer-address-manager.tsx:38` localStorage |
| Quên mật khẩu / reset mật khẩu | `forgot-password/page.tsx:18`, `reset-password/page.tsx:32` — `setTimeout` giả. **Backend không có endpoint nào** |
| Đa tenant / multi-branch | Không có cột tenant/branch nào trong 29 bảng |
| CI/CD, Dockerfile | `.github/` không tồn tại; không có `Dockerfile` nào |
| Test frontend | `package.json:5-13` không có script `test`, devDependencies không có test runner |

## 4. Vai trò / actor

Có 3 role (`identity/domain/UserRole.java`):

| Role | Nguồn | Phạm vi |
|---|---|---|
| `CUSTOMER` | `AuthService.java:51` — mọi đăng ký đều là CUSTOMER | Storefront + `/account` + `/cart` + `/checkout` + `/orders/my-orders` |
| `STAFF` | Chủ shop tạo ở `/admin/staff` | Các phần được giao (`StaffPart`): đơn hàng, khách hàng, hàng hóa, danh mục, tin tức, banner, giảm giá, số liệu |
| `ADMIN` | Tài khoản đầu tiên từ `ADMIN_EMAIL`, hoặc chủ shop tạo thêm | Toàn bộ `/api/v1/admin/**` |

> `STAFF` có từ 2026-12-26 (V26).

## 5. Module lớn

Root package `vn.homestore.api` (`HomestoreApiApplication.java:1`), 6 bounded context, **148 file .java** ở `src/main/java`:

| Context | Sub-module | File chính |
|---|---|---|
| `catalog` | `category`, `brand`, `attribute`, `product`, `variant`, `media`, `productattribute` (7) | 7 nhóm, mỗi nhóm 1 domain + 1 service + 1 repo |
| `identity` | — | `AuthService`, `AdminCustomerService`, `SecurityConfig`, `AdminAccountInitializer` |
| `inventory` | — | `InventoryService`, `InventoryItem`, `InventoryRepository` |
| `cart` | — | `CartService`, `Cart`, `CartItem` |
| `order` | — | `OrderService`, `Order`, `OrderItem`, 4 enum |
| `common` | — | 4 exception, `ConstraintViolationDetector`, `SlugNormalizer`, `RequestCorrelationFilter` |

## 6. Luồng request

```mermaid
flowchart TD
    B[Browser] -->|fetch /api/backend/v1/...| N[Next.js rewrite<br/>next.config.ts:8-15]
    N -->|HTTP same-origin| S[Spring Security filter chain<br/>SecurityConfig.java:94]
    S --> R[RequestCorrelationFilter<br/>gán X-Request-Id vào MDC]
    R --> C[Controller<br/>api/]
    C --> V{Jakarta Validation<br/>@Valid}
    V -->|fail| G[GlobalExceptionHandler<br/>→ problem+json]
    V -->|ok| SV[Service<br/>application/]
    SV --> RP[Repository<br/>infrastructure/]
    RP --> DB[(SQL Server<br/>29 bảng)]
    DB --> RP
    RP --> SV
    SV --> D[Response DTO record]
    D --> C
    C --> N
    N --> B
```

**Không có message queue, không có AI/ML, không có service ngoài.** Đây là một deployable duy nhất.

## 7. Luồng dữ liệu quan trọng

### 7.1 Checkout (ghi tiền — cẩn thận)

```
order-api.ts:29  POST /api/backend/v1/checkout  (credentials:'include' + CSRF header + X-Cart-Token)
  → CheckoutController.java:31  resolveSessionToken() + resolveUserId()
    → OrderService.checkout()  @Transactional  (OrderService.java:38,60)
       1. cartService.getCart(sessionToken, userId)          :61
       2. nếu cart rỗng → InvalidRequestException (400)      :63-65
       3. VÒNG LẶP: inventoryService.deductStock(...)         :68-70
       4. generateOrderNumber() = "HS-"+yyyyMMdd+"-"+6 ký tự UUID  :248-252
       5. new Order(... shippingFee=0, discountAmount=0 ...)  :77-97
       6. orderRepository.save(order)                          :99
       7. VÒNG LẶP: new OrderItem(... attributesJson ...)     :101-126
       8. cartService.clearCart(sessionToken, userId)          :129
```

> **Rủi ro quan sát được** (`OrderService.java:68-70`): trừ kho chạy **trước** khi tạo order và trước khi
> insert order_items. Nếu `orderRepository.save` lỗi (VD trùng `UX_orders_order_number`) thì `@Transactional`
> rollback toàn bộ — an toàn. **Nhưng** nếu `attributes_json` lỗi serialize, `JacksonException` bị **nuốt im lặng**
> (`:107`) và order vẫn tạo với `attributesJson = null`.

### 7.2 Hủy đơn → hoàn kho

`OrderService.adminUpdateOrderStatus()` (`:167-184`): nếu chuyển sang `CANCELLED` **từ trạng thái khác**,
gọi `inventoryService.adjustStock(variantId, new AdjustStockRequest(quantity))` cho từng item (`:172-177`).
`CANCELLED` là trạng thái cuối (`OrderStatus.canTransitionTo()`) nên một đơn chỉ hoàn kho một lần.

### 7.3 Giỏ hàng guest → user

`CartService.getOrCreateCartEntity()` (`:67-94`):
- có `userId` → tìm cart theo user; không có thì tìm theo `sessionToken` và `cart.linkUser(userId)` (`:78`)
- không có `userId` → tìm/tạo theo `sessionToken`; token rỗng thì sinh `UUID.randomUUID()` (`:92-93`)

Token đến từ header `X-Cart-Token` → cookie `HOMESTORE_CART_TOKEN` → UUID mới (`CartController.java:98-122`).

## 8. Domain model (29 bảng)

```mermaid
erDiagram
    categories ||--o{ categories : parent_id
    categories ||--o{ products : FK_products_category
    categories ||--o{ banners : FK_banners_category
    products ||--o{ banners : FK_banners_product
    articles ||--o{ article_tags : FK_article_tags_article
    articles ||--o{ article_views : FK_article_views_article
    user_accounts ||--o{ staff_parts : FK_staff_parts_user
    user_accounts ||--o{ shop_changes : FK_shop_changes_actor
    promotions ||--o{ promotion_prices : FK_promotion_prices_promotion
    product_variants ||--o{ promotion_prices : FK_promotion_prices_variant
    categories ||--o{ category_attributes : FK_category_attributes_category
    attributes ||--o{ category_attributes : FK_category_attributes_attribute
    products ||--o{ product_views : FK_product_views_product
    categories ||--o| home_groups : FK_home_groups_category
    brands ||--o{ products : FK_products_brand
    products ||--o{ product_variants : FK_product_variants_product
    products ||--o{ product_media : FK_product_media_product
    products ||--o{ product_attributes : FK_product_attributes_product
    attributes ||--o{ attribute_values : FK_attribute_values_attribute
    attributes ||--o{ product_attributes : FK_product_attributes_attribute
    product_attributes ||--o{ product_attribute_values : FK_pav_product_attribute
    attribute_values ||--o{ product_attribute_values : FK_pav_attribute_value
    product_variants ||--o{ variant_attribute_values : FK_vav_variant
    product_attributes ||--o{ variant_attribute_values : FK_vav_product_attribute
    attribute_values ||--o{ variant_attribute_values : FK_vav_attribute_value
    product_variants ||--|| inventory_items : FK_inventory_items_variant
    user_accounts ||--o{ carts : FK_carts_user
    carts ||--o{ cart_items : FK_cart_items_cart
    product_variants ||--o{ cart_items : FK_cart_items_variant
    user_accounts ||--o{ orders : FK_orders_user
    orders ||--o{ order_items : FK_order_items_order
    products ||--o{ order_items : FK_order_items_product
    product_variants ||--o{ order_items : FK_order_items_variant
```

**Quan sát quan trọng:** mọi FK đều `ON DELETE NO ACTION` hoặc `SET NULL` — **không FK nào `ON DELETE CASCADE` trừ**
`FK_cart_items_cart`, `FK_order_items_order`, `FK_article_tags_article` và `FK_article_views_article`. Sản phẩm/variant **không bao giờ bị xoá cứng** khi còn tham chiếu.

## 9. Database tổng quan

- Engine: **Microsoft SQL Server 2022**, chạy trong Docker (`infrastructure/docker-compose.yml:3`)
- Migration: **Flyway**, `classpath:db/migration`, **21 file V1–V21** đã apply
- Hibernate: `ddl-auto: none` (`application.yaml:28`) — Hibernate **không** được tạo schema
- Tách credential: app chạy `homestore_app`, Flyway chạy `homestore_migrator` (`application.yaml:13,19`)
- Chi tiết: [`AI_DATABASE.md`](AI_DATABASE.md)

## 10. Authn / Authz

- **Session cookie**, KHÔNG phải JWT. `SecurityConfig.java:107-108` `SessionCreationPolicy.IF_REQUIRED`
- Mật khẩu: `PasswordEncoderFactories.createDelegatingPasswordEncoder()` (`SecurityConfig.java:42`) — bcrypt mặc định
- Email chuẩn hoá lowercase-trim trước khi tra cứu (`AuthService.java:95-97`, `SecurityConfig.java:48`)
- CSRF: `HttpSessionCsrfTokenRepository`, token lấy qua `GET /api/v1/auth/csrf` (`SecurityConfig.java:79-81`)
- `requireExplicitSave(true)` (`SecurityConfig.java:106`) — bắt buộc lưu SecurityContext thủ công trong `AuthController`
- Mặc định: `.anyRequest().denyAll()` (`SecurityConfig.java:127`)
- Chi tiết: [`AI_SECURITY.md`](AI_SECURITY.md)

## 11. Vòng đời thực thể chính

| Thực thể | Vòng đời | Nguồn |
|---|---|---|
| Product | `DRAFT → ACTIVE ⇄ INACTIVE → ARCHIVED` (terminal) | `ProductStatus.java:3-7`, `Product.archive()` `:89-95` |
| ProductVariant | `DRAFT / ACTIVE / INACTIVE → ARCHIVED` | `VariantStatus.java:3-7`, `ProductVariant.archive()` `:119-125` |
| Order | `PENDING, CONFIRMED, PROCESSING, SHIPPED, DELIVERED, CANCELLED` | `OrderStatus.java:3-9` |
| PaymentStatus | `PENDING, PAID, FAILED, REFUNDED` | `PaymentStatus.java:3-7` |
| InventoryStatus | **Tính toán**, không lưu — `getStatus()` từ available/threshold | `InventoryItem.getStatus()` `:63-72` |
| Cart | Không có status; `touch()` cập nhật `updated_at` | `Cart.java:51-53` |

> `OrderStatus` **không có state machine**. `Order.updateStatus()` (`Order.java:136-144`) nhận bất kỳ
> giá trị hợp lệ nào và gán thẳng. Không có chặn chuyển `DELIVERED → PENDING`.
> Chi tiết: [`AI_DOMAIN_RULES.md`](AI_DOMAIN_RULES.md)

## 12. Tích hợp bên ngoài

**KHÔNG CÓ.** Xác minh:
- `pom.xml:32-88` — 11 dependency, không có HTTP client lưu trữ, SDK payment, message broker
- `docker-compose.yml` — chỉ 1 service `sqlserver`
- Grep `Cors` trong toàn bộ `src/main/java` → **0 kết quả**

## 13. Dependency quan trọng

| Dependency | Vai trò | Evidence |
|---|---|---|
| `spring-boot-starter-webmvc` | HTTP, MVC | `pom.xml:51` |
| `spring-boot-starter-data-jpa` | Hibernate 7.x, repository | `pom.xml:38` |
| `spring-boot-starter-security` | Filter chain, session | `pom.xml:43` |
| `spring-boot-starter-validation` | Jakarta Validation | `pom.xml:48` |
| `spring-boot-starter-flyway` + `flyway-sqlserver` | Migration engine | `pom.xml:55,59` |
| `com.microsoft.sqlserver:mssql-jdbc` | Driver (runtime) | `pom.xml:69-72` |
| `spring-boot-starter-actuator` | `/actuator/health` | `pom.xml:34` |
| `lombok` | Annotation processor | `pom.xml:74` |
| Jackson (`tools.jackson`) | **Jackson 3**, namespace mới | `OrderService.java:3-5` dùng `tools.jackson.databind` |

> Frontend dùng `next/font/google` (`app/layout.tsx:2`) — build cần mạng.
