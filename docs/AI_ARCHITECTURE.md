# AI_ARCHITECTURE

> Đặc tả kiến trúc kèm `file:line`. Giải thích "tại sao" cho người đọc: [`ARCHITECTURE.md`](ARCHITECTURE.md).

## 1. Kiến trúc tổng thể

**Modular Monolith**, single deployable, package-by-feature.

| Thuộc tính | Giá trị | Evidence |
|---|---|---|
| Số deployable | 2 (API + Web) | `run-all.ps1` chạy 2 tiến trình |
| Số process backend | 1 | `HomestoreApiApplication.java:9-11` |
| Message broker | **KHÔNG** | Grep: không có dependency broker trong `pom.xml:32-88` |
| Cached layer | **KHÔNG** | `pom.xml` không có Redis/Caffeine |
| Dịch vụ ngoài | **KHÔNG** | `docker-compose.yml` chỉ 1 service |

## 2. Package structure

```text
homestore-api/src/main/java/vn/homestore/api/
├── HomestoreApiApplication.java          @SpringBootApplication
├── catalog/                              ← 7 sub-module
│   ├── attribute/       {api, application, domain, infrastructure}
│   ├── brand/           {api, application, domain, infrastructure}
│   ├── category/        {api, application, domain, infrastructure}
│   ├── media/           {api, application, domain, infrastructure}
│   ├── product/         {api, application, domain, infrastructure}  ← lớn nhất: 16 file api
│   ├── productattribute/{api, application, domain, infrastructure}
│   └── variant/         {api, application, domain, infrastructure}
├── identity/
│   ├── api/             AuthController, AdminCustomerController, AdminStaffController + DTO
│   ├── application/     AuthService, AdminCustomerService, StaffService
│   ├── domain/          UserAccount, UserRole, StaffPart
│   ├── infrastructure/  UserAccountRepository, CustomerAccountRepository, AdminAccountInitializer
│   └── security/        SecurityConfig, SignedInUser, AccountUserDetailsService,
│                        ActiveAccountFilter, LoginLimiter, ApiAuthenticationEntryPoint,
│                        ApiAccessDeniedHandler, ApiSecurityProblemWriter
├── inventory/           {api, application, domain, infrastructure}
├── cart/                {api, application, domain, infrastructure}
├── order/               {api, application, domain, infrastructure}
└── common/
    ├── error/           4 exception + GlobalExceptionHandler
    ├── persistence/     ConstraintViolationDetector
    ├── text/            SlugNormalizer
    └── web/             RequestCorrelationFilter
```

Quy ước bắt buộc: **mỗi feature package có đủ 4 tầng**, kể cả khi tầng nhỏ (VD `catalog/brand/domain` chỉ 1 file).

## 3. Layer responsibilities

| Tầng | Annotation đặc trưng | Ví dụ |
|---|---|---|
| `api` | `@RestController`, record DTO | `AdminProductController.java:18-19` |
| `application` | `@Service`, `@Transactional` | `ProductService.java:22-23` |
| `domain` | `@Entity`, `@Table`, `@Column` | `Product.java:14-15` |
| `infrastructure` | `extends JpaRepository` / `@Repository` | `ProductRepository.java:11` |

## 4. Dependency direction

```mermaid
flowchart LR
    API["api/<br/>Controller + DTO"]
    APP["application/<br/>Service"]
    DOM["domain/<br/>Entity + Enum"]
    INF["infrastructure/<br/>Repository"]

    API -->|import| APP
    API -->|"import repo (được phép:<br/>resolve current user/token)"| INF
    APP -->|import| DOM
    APP -->|import| INF
    APP -->|"import service khác"| APP
    INF -->|import| DOM
    DOM -.->|"KHÔNG import"| API
    DOM -.->|"KHÔNG import"| APP
    DOM -.->|"KHÔNG import"| INF
```

### 4.1 Ngoại lệ có chủ đích: Controller đọc repo

3 controller import `UserAccountRepository` để resolve identity hiện tại:

- `CartController.java:19,32` — `resolveUserId(authentication)` (`:124-131`)
- `CheckoutController.java:15,24` — `resolveUserId()` (`:61-68`)
- `OrderController.java:13,24` — tra user trước `listMyOrders` (`:42-45`)

**Đánh giá:** đây là **SUSPECTED technical debt**, không phải bug. Lý do: cần map `Authentication.getName()` (email)
→ `UserAccount.id`. Nếu sau này thêm authentication mechanism khác, logic này lặp ở 3 nơi phải sửa.
**Khuyến nghị (chưa thực hiện):** gom vào `identity/application/CurrentUserResolver`.

### 4.2 Vi phạm dependency đã quan sát được

| # | Vi phạm | Evidence | Tác động |
|---|---|---|---|
| 1 | `cart/application/CartService` đọc trực tiếp **6 repository của 4 feature khác** | `CartService.java:41-47` import `ProductVariantRepository`, `ProductRepository`, `ProductMediaRepository`, `InventoryRepository`, `PublicProductAttributeQueryService` | `cart` phụ thuộc cứng vào `catalog` + `inventory`. Đổi cấu trúc `catalog` sẽ phá `cart` |
| 2 | `order/application/OrderService` import DTO của `cart` | `OrderService.java:11-12` `CartItemResponse`, `CartResponse` | `order` phụ thuộc tầng `api` của `cart` — vi phạm "không trả DTO qua boundary" |
| 3 | `order/application/OrderService` import DTO của `inventory` | `OrderService.java:16` `AdjustStockRequest` | Như trên |
| 4 | `cart/application/CartService` import DTO public của `catalog.product` | `CartService.java:15` `PublicVariantAttributeValueResponse` | Như trên |
| 5 | `order/api/CheckoutController` import hằng từ `cart.api` | `CheckoutController.java:14` `CartController.CART_TOKEN_HEADER` | `order` API phụ thuộc `cart` API |

> **Khuyến nghị (chưa thực hiện):** `order` nên gọi `CartService` qua một abstraction nội bộ của chính `order`
> (VD `CheckoutCartSnapshot`), không dùng DTO của `cart`.

## 5. Service boundary

### 5.1 Service public (cross-module)

| Service | Được ai gọi | Bằng chứng |
|---|---|---|
| `CategoryService` | `ProductService`, `CategoryController`, `AdminCategoryController` | `ProductService.java:45` |
| `BrandService` | `ProductService`, `BrandController`, `AdminBrandController` | `ProductService.java:47` |
| `ProductService` | `ProductAttributeService` | `ProductAttributeService.java:29,44` |
| `AttributeService` | `ProductAttributeService` | `ProductAttributeService.java:30,46` |
| `CartService` | `OrderService` | `OrderService.java:13,61,129` |
| `InventoryService` | `OrderService` | `OrderService.java:17,69,175` |
| `AuthService` | `AuthController`, `SecurityConfig` (static method) | `SecurityConfig.java:48` gọi `AuthService.normalizeEmail()` |

### 5.2 Service read-only (`@Transactional(readOnly = true)`)

`PublicProductService` (`PublicProductService.java:44`) là service **chỉ đọc** phục vụ storefront API.
Method `getActiveProductOrThrow` trong `ProductService` (`:145`) **tên gây hiểu nhầm** — nó chỉ chặn
`ARCHIVED`, không chặn `INACTIVE` (`:148-150`). Và nó **không** có `@Transactional(readOnly = true)`
⇒ đọc `Product` rồi trả entity ra ngoài tầng `application` (vi phạm quy tắc 2.4 ở `AI_RULES.md`).

### 5.3 `PublicProductAttributeQueryService` đặt sai chỗ

File nằm ở `catalog/product/infrastructure/` nhưng lại **trả DTO của tầng `api`** (`PublicProductAttributeResponse`).
Đây là điểm giao giữa `infrastructure` ↔ `api` — vi phạm dependency direction.

## 6. Security architecture

```mermaid
flowchart TD
    REQ[HTTP Request] --> RCS[RequestCorrelationFilter<br/>OncePerRequestFilter<br/>gán X-Request-Id → MDC]
    RCS --> CSRF[CsrfFilter<br/>HttpSessionCsrfTokenRepository]
    CSRF --> SC[SecurityContextHolderFilter<br/>requireExplicitSave=true]
    SC --> AUTH[UsernamePasswordAuthenticationFilter<br/>formLogin/httpBasic DISABLED]
    AUTH --> EXC[ExceptionTranslationFilter]
    EXC -->|permitAll| DISC[DispatcherServlet]
    EXC -->|thiếu auth| EP[ApiAuthenticationEntryPoint<br/>→ 401 problem+json]
    EXC -->|thiếu role| ADH[ApiAccessDeniedHandler<br/>→ 403 problem+json]
    DISC --> CTRL[@RestController]
    CTRL --> GEH[GlobalExceptionHandler<br/>@RestControllerAdvice]
```

Đăng nhập **không** đi qua filter. `AuthController.login()` (`AuthController.java:58-91`) gọi thẳng
`authenticationManager.authenticate(...)`, rồi **tự** gọi `sessionAuthenticationStrategy.onAuthentication()`
(`:71-75`) và **tự** `securityContextRepository.saveContext()` (`:80-84`) — vì `requireExplicitSave(true)`
(`SecurityConfig.java:106`) đã tắt auto-save.

Chi tiết ma trận phân quyền: [`AI_SECURITY.md`](AI_SECURITY.md).

## 7. Persistence

| Khía cạn | Quyết định | Evidence |
|---|---|---|
| ORM | Hibernate qua Spring Data JPA | `pom.xml:38` |
| DDL | **Flyway**, Hibernate `ddl-auto: none` | `application.yaml:16,28` |
| Quan hệ entity | **Scalar FK, không dùng `@ManyToOne`/`@OneToMany`** | `Product.categoryId` là `Long` (`Product.java:22-23`), không phải `Category` |
| Idempotence | Entity có `@PrePersist`/`@PreUpdate` hoặc set trong constructor | 2 phong cách đang dùng song song — xem mục 8 |
| Query | Spring Data derived + 1 chỗ JDBC thuần | `PublicProductAttributeQueryService.java:25-39,73-88` |
| Constraint mapping | `ConstraintViolationDetector` dò message chứa tên constraint | `ConstraintViolationDetector.java:11-20` |
| Locking | **KHÔNG** có `@Version` / optimistic lock ở bất kỳ entity nào | Grep `@Version` → 0 kết quả |

### 7.1 Rủi ro do thiếu optimistic lock

`InventoryItem` không có `@Version`. Hai luồng checkout đồng thời cùng 1 variant có thể đọc cùng
`quantityOnHand`, cùng trừ, rồi ghi đè ⇒ **mất cập nhật (lost update)**.

Tương tự `OrderService.checkout()` (`:68-70`) trừ kho **không** reserve trước, và
`CartService.validateStockAvailability()` (`:191-201`) chỉ kiểm tra, không giữ chỗ.

**Trạng thái: SUSPECTED RISK** — chưa verify được vì cần SQL Server + test concurrency.

## 8. Timestamp — 2 phong cách đang dùng song song

| Phong cách | Cách set | Entity dùng |
|---|---|---|
| A: `@PrePersist`/`@PreUpdate` | `LocalDateTime.now(ZoneOffset.UTC)` | `UserAccount.java:58-67`, `Category.java:57-66`, `Brand.java:57-66` |
| B: `@PrePersist` với `now()` không timezone | `LocalDateTime.now()` | `Attribute.java:48-57`, `AttributeValue.java:47-56`, `ProductAttribute.java:49-58` |
| C: set trong constructor | `LocalDateTime.now()` | `Product.java:72-73`, `ProductVariant.java:88-89`, `Order.java:132-133`, `Cart.java:42-43`, `CartItem.java:47-48`, `InventoryItem.java:55-56`, `ProductMedia.java:61-62`, `OrderItem.java:89` |

**Vấn đề:** SQL Server dùng `SYSUTCDATETIME()` làm default (`V5:12`), nhưng JPA **ghi đè** bằng
`LocalDateTime.now()` (giờ máy server) ở phong cách B và C. Nếu server chạy múi giờ khác UTC,
`created_at` lệch với `DEFAULT`.

**Trạng thái: OBSERVED** — khuyến nghị chuẩn hoá về `now(ZoneOffset.UTC)` nhưng **chưa thực hiện**
(cần migration sửa dữ liệu cũ).

## 9. DTO / Validation

| Nguyên tắc | Thực hiện |
|---|---|
| Entity không ra controller | **Có** — mọi response là `record` kèm `from(entity)` |
| Request validate tại biên | **Có** — `@Valid` ở mọi `@RequestBody` |
| Validation lỗi → `errors` map | **Có** — `GlobalExceptionHandler.java:41-45` |
| Message tiếng Anh | **Không nhất quán** — business rule dùng tiếng Anh (`ProductService.java:84`), auth dùng tiếng Việt (`AuthService.java:84`) |

## 10. State transition — chỗ state bị ghi trực tiếp

`Order` **không có state machine**. `Order.updateStatus()` (`Order.java:136-144`) gán thẳng:

```java
public void updateStatus(OrderStatus newOrderStatus, PaymentStatus newPaymentStatus) {
    if (newOrderStatus != null) { this.orderStatus = newOrderStatus; }
    if (newPaymentStatus != null) { this.paymentStatus = newPaymentStatus; }
    this.updatedAt = LocalDateTime.now();
}
```

Không có chặn `DELIVERED → PENDING`, không chặn `CANCELLED → SHIPPED`.
Tác động bù lại: `OrderService.adminUpdateOrderStatus()` (`:172-177`) chỉ hoàn kho khi
`CANCELLED` và `order.getOrderStatus() != CANCELLED` — tức chuỗi `CANCELLED → SHIPPED → CANCELLED`
sẽ hoàn kho **hai lần**.

**Trạng thái: OBSERVED bug** (không cần test để xác nhận logic, nhưng chưa reproduce runtime).

## 11. Error handling flow

```mermaid
flowchart TD
    EXC[Exception trong controller/service] --> GEH{Loại nào?}
    GEH -->|MethodArgumentNotValid| V[400 + errors map<br/>GlobalExceptionHandler:29]
    GEH -->|InvalidRequestException| IR[400<br/>:80]
    GEH -->|ResourceNotFoundException| NF[404<br/>:52]
    GEH -->|AuthenticationFailedException| AF[401<br/>:94]
    GEH -->|ResourceConflictException| CF[409<br/>:66]
    GEH -->|DataIntegrityViolation| DIV[500 + log.error<br/>:108]
    GEH -->|còn lại| GEN[500 + log.error<br/>:123]
    V --> RID[thêm requestId từ MDC<br/>:138]
    IR --> RID
    NF --> RID
    AF --> RID
    CF --> RID
    DIV --> RID
    GEN --> RID
```

## 12. Frontend architecture

```text
homestore-web/src/
├── app/                    App Router — 38 route (subagent đếm 48 file .ts/.tsx)
│   ├── layout.tsx          root: CartProvider + WishlistProvider + font
│   ├── (storefront)/       15 route — có SiteHeader/SiteFooter
│   ├── admin/              22 route — KHÔNG có server-side auth guard
│   └── dev/                1 route (design-system, robots: noindex)
├── components/             40 file — ui/ layout/ home/ auth/ account/ brand/ admin/
├── features/               61 file — 8 vertical slice + admin/*
├── lib/                    11 file — auth/ config/ utils/ + format-currency.ts
├── hooks/                  RỖNG
├── types/                  RỖNG
└── styles/tokens.css       design token trong @theme của Tailwind v4
```

### 12.1 Rendering strategy

| Ký hiệu build | Nghĩa | Route ví dụ |
|---|---|---|
| `○` Static | Prerender lúc build | `/admin`, `/admin/products`, `/products` |
| `ƒ` Dynamic | Server-render mỗi request | `/cart`, `/checkout`, `/login`, `/products/[slug]`, `/orders/[orderNumber]` |

Evidence: output `npm run build` (VERIFIED).

### 12.2 Data fetching strategy

| Nơi | Cách | Cache |
|---|---|---|
| Server Component — auth | `fetch(`${apiOrigin}/api/v1/auth/me`, {cache:'no-store'})` + forward cookie thủ công | Không |
| Server Component — catalog | `fetch(`${apiOrigin}/api/v1/products`)` | `no-store` |
| Client Component | `fetch('/api/backend/v1/...', {credentials:'include'})` qua Next rewrite | `no-store` |

**Không có** `fetch` caching, **không có** `React.cache()`, **không có** revalidation tag.
Hệ quả: mỗi lần xem PDP gọi API 2 lần (`products/[slug]/page.tsx:19` và `:39`).

### 12.3 State management

| Loại | Cơ chế | Vị trí |
|---|---|---|
| Server data | Fetch trong Server Component, truyền props | `app/**/page.tsx` |
| Cart | React Context + `useState` | `features/cart/context/cart-context.tsx` |
| Wishlist | Context + localStorage | `features/wishlist/context/wishlist-context.tsx:26` |
| Form | `useState` cục bộ trong component | `features/*/components/*-form.tsx` |
| Server state lib | **KHÔNG** — không có SWR/React Query/Zustand/Redux | `package.json:14-29` |

## 13. Build & configuration

| Nút | Backend | Frontend |
|---|---|---|
| Entry point | `HomestoreApiApplication.main()` `:9` | `src/app/layout.tsx:27` |
| Config | `application.yaml` (29 dòng, duy nhất) | `next.config.ts` (18 dòng) |
| Profiles | **KHÔNG** — không có `application-{profile}.yaml` | `NODE_ENV` của Next |
| Port | `SERVER_PORT` default `18080` | dev `3000` |

### 13.1 Frontend config duy nhất: rewrite

```ts
// next.config.ts:7-16
const nextConfig: NextConfig = {
  async rewrites() {
    return [{
      source: '/api/backend/:path*',
      destination: `${apiOrigin}/api/:path*`,
    }];
  },
};
```

Không có `images`, `headers`, `experimental`, `output` ⇒ không có security header từ Next.
Không có `output: 'standalone'` ⇒ deploy phải có `node_modules`.

## 14. Migration engine

| Khía cạn | Cấu hình | Evidence |
|---|---|---|
| Engine | Flyway | `pom.xml:55` |
| Driver | `flyway-sqlserver` | `pom.xml:59` |
| Location | `classpath:db/migration` | `application.yaml:21` |
| Baseline | `baseline-on-migrate: false` | `application.yaml:22` |
| Clean | `clean-disabled: true` | `application.yaml:23` |
| Naming validation | `validate-migration-naming: true` | `application.yaml:24` |
| Credential | URL/user/pass riêng cho Flyway | `application.yaml:18-20` |

Phân tách credential là quyết định kiến trúc có chủ đích — xem `AI_DATABASE.md` mục 4.
