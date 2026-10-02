# AI_RULES

> Luật bắt buộc khi sửa code. Mỗi luật kèm `file:line` làm bằng chứng.
> Nếu luật mâu thuẫn với code hiện tại → **code thắng**, luật này cần sửa.

## 1. Coding — Backend (Java 17)

| # | Luật | Bằng chứng |
|---|---|---|
| 1.1 | Constructor injection qua constructor. **Không** `@Autowired` field | Toàn bộ service, VD `ProductService.java:31-37` |
| 1.2 | DTO là `record`, đặt ở tầng `api/`, có static factory `from(entity)` | `ProductResponse.java:23`, `BrandResponse.from()` |
| 1.3 | Request DTO validate bằng Jakarta Validation annotation, controller nhận `@Valid @RequestBody` | `CreateCategoryRequest.java:8-32`, `AdminProductController.java:40` |
| 1.4 | `@Transactional` ở **cấp class** cho service, ghi đè `@Transactional(readOnly = true)` cho method chỉ đọc | `ProductService.java:23` class-level, `:137` readOnly |
| 1.5 | Dùng `saveAndFlush()` khi cần constraint DB fail ngay trong service | `ProductService.java:71,117`, `AuthService.java:55` |
| 1.6 | Không dùng `var` cho field. Có thể dùng cho biến cục bộ |VD `OrderService.java:186` `var orderPage` |
| 1.7 | Comment tiếng Anh trong code. Message nghiệp vụ hướng user có thể tiếng Việt | `ProductService.java:84` tiếng Anh vs `AuthService.java:84` tiếng Việt |

## 2. Architecture — 4 tầng, package-by-feature

```text
vn.homestore.api.<context>[.<sub>]
├── api/             Controller + Request/Response DTO.  KHÔNG chứa business logic.
├── application/     Service = điều phối use case + transaction boundary.
├── domain/          JPA entity + enum.  Quy tắc state nằm ở đây (VD Product.archive()).
└── infrastructure/  Spring Data Repository + JDBC query helper.
```

| # | Luật | Bằng chứng |
|---|---|---|
| 2.1 | **Dependency direction chỉ đi xuống**: `api → application → domain ← infrastructure` | VD `CartController.java:16-17` import service + `UserAccountRepository` |
| 2.2 | Controller KHÔNG được chứa logic nghiệp vụ. VD `CartController` chỉ resolve token/user rồi delegate | `CartController.java:39-96` |
| 2.3 | `domain/` không được import từ `infrastructure/` hoặc `api/` | VD `Product.java:3-12` chỉ import JPA + java.time |
| 2.4 | Feature không sửa trực tiếp entity/repo của feature khác. Qua service | `ProductService.java:45` gọi `categoryService.getCategoryById()` |
| 2.5 | Dùng `@Repository` + `JdbcTemplate` khi query phức tạp hơn JPQL | `PublicProductAttributeQueryService.java:15-16` |
| 2.6 | Đặt code dùng chung vào `common/`, chia theo vai trò: `error/`, `persistence/`, `text/`, `web/` | 4 thư mục, 8 file |

## 3. Trách nhiệm từng tầng

| Tầng | Được làm | KHÔNG được làm |
|---|---|---|
| `api` | Nhận request, validate, gọi 1 service, map exception sang HTTP status | Truy vấn repo, viết if-else nghiệp vụ, giữ transaction |
| `application` | Transaction boundary, validate nghiệp vụ, gọi repo/service khác | Trả entity ra ngoài, chứa annotation JPA |
| `domain` | State transition, invariant, thuộc tính dẫn xuất (`getAvailableQuantity()`) | Import Spring MVC/Security, biết HTTP |
| `infrastructure` | Truy vấn DB, map exception constraint thành domain signal | Chứa quyết định nghiệp vụ |

## 4. Transaction

| # | Luật | Bằng chứng |
|---|---|---|
| 4.1 | Một use case = một transaction. Boundary đặt ở method `@Service` | `OrderService.java:39` class-level `@Transactional` |
| 4.2 | Method chỉ đọc phải `@Transactional(readOnly = true)` | `InventoryService.java:70,78`, `AuthService.java:61` |
| 4.3 | Không tự gọi `@Transactional` trên controller | `AdminProductController.java` không có |
| 4.4 | Bắt `DataIntegrityViolationException` **quanh `saveAndFlush`**, không bắt rộng | `ProductService.java:73-76`, `AttributeService.java:212-222` |
| 4.5 | Exception đã bị service convert thành `ResourceConflictException` thì **rethrow** hoặc return, không nuốt | `ProductService.java:74-75` `handlePersistenceExceptions(ex); throw ex;` |
| 4.6 | Không dùng `PROPAGATION_REQUIRES_NEW` — không có ví dụ nào trong codebase | Grep: 0 kết quả |

## 5. Validation

| # | Luật | Bằng chứng |
|---|---|---|
| 5.1 | Constraint cấu trúc (độ dài, `@NotNull`, `@Min`) dùng annotation trên DTO | `CreateCategoryRequest.java`, `CheckoutRequest.java:9-42` |
| 5.2 | Constraint phụ thuộc dữ liệu (unique, FK tồn tại) kiểm tra bằng `existsBy*` trước, **và** bắt constraint như lưới an toàn | `AttributeService.java:41-46` exists-check, `:215-220` constraint fallback |
| 5.3 | Lỗi validation trả **400** + `problem+json` với `errors` map | `GlobalExceptionHandler.java:29-50` |
| 5.4 | Không dùng `@Valid` ở tầng `domain` | VD `Product.java` không có |
| 5.5 | Chuẩn hoá text trước khi lưu: `trim()` + `replaceAll("\\s+", " ")` | `ProductService.java:167,177`, `AuthService.java:100` |

## 6. Money

| # | Luật | Bằng chứng |
|---|---|---|
| 6.1 | **Bắt buộc `BigDecimal`** cho mọi số tiền và giá | `ProductVariant.price` `:35`, `Order.totalAmount` `:81`, `CartItem.unitPrice` `:30` |
| 6.2 | Không dùng `double`, `float`, `long` cho tiền | Grep: không có |
| 6.3 | Cột tiền: `DECIMAL(19, 2)` | `V9__add_variant_pricing.sql:2`, `V13__create_orders.sql:18-21` |
| 6.4 | So sánh tiền dùng `BigDecimal.compareTo()` hoặc `.equals()`, **không** dùng `==` | `ProductVariantService.java:185,193` dùng `compareTo(BigDecimal.ZERO) < 0` |
| 6.5 | Giá không được âm; `compareAtPrice >= price` | `ProductVariantService.validatePricing()` `:184-201`, `V9:9-11` |
| 6.6 | `cost_price` là chi phí nội bộ. **Không** trả ra DTO public | `PublicProductVariantResponse` không có `costPrice` (`PublicProductService.java:198-209`) |
| 6.7 | Đơn vị tiền tệ lưu `VARCHAR(3)` cạnh mỗi số tiền | `Order.currency` `:69`, `Cart.currency` `:27` |
| 6.8 | Tổng đơn = `subtotal + shippingFee - discountAmount` | `OrderService.java:75` |

## 7. Enum / State

| # | Luật | Bằng chứng |
|---|---|---|
| 7.1 | Enum lưu dạng `EnumType.STRING` + có `CHECK` constraint trong SQL | `Product.java:40` vs `V5:28-30` |
| 7.2 | Giá trị enum phải khớp **chính xác** `CHECK` constraint. Thêm enum ⇒ thêm migration | `ProductStatus.java:3-7` vs `V5:29` |
| 7.3 | State transition thực hiện bằng **method trên entity** (`archive()`), không set field từ service | `Product.archive()` `:89-95`, `ProductVariant.archive()` `:119-125` |
| 7.4 | Transition terminal phải **idempotent** | `Product.archive()` `:90` guard `if (status != ARCHIVED)` |
| 7.5 | CHECK constraint archive-consistency bắt buộc cho bảng có `archived_at` | `V5:32-35`, `V8:17-20` |
| 7.6 | `InventoryStatus` là enum **tính toán**, không có cột DB | `InventoryItem.getStatus()` `:63-72` |

## 8. Security

| # | Luật | Bằng chứng |
|---|---|---|
| 8.1 | Endpoint mới **phải** khai báo trong `SecurityConfig.authorizeHttpRequests` | `SecurityConfig.java:110-127`, mặc định `denyAll()` |
| 8.2 | URL admin bắt buộc dùng prefix `/api/v1/admin/**` | 9 `Admin*Controller` đều tuân thủ |
| 8.3 | Method state-mutating (POST/PUT/DELETE) cần CSRF token | `HttpSessionCsrfTokenRepository` `SecurityConfig.java:79-81` |
| 8.4 | Lỗi 401/403 phải trả `application/problem+json` | `ApiSecurityProblemWriter.java:29-39` |
| 8.5 | Không log password, token, secret, PII đầy đủ | `docs/backend-architecture.md:60` |
| 8.6 | Không dùng `@PreAuthorize` — codebase dùng **duy nhất** path matcher | Grep `@PreAuthorize|@Secured` → 0 kết quả |
| 8.7 | Email luôn normalize lowercase-trim trước khi query user | `AuthService.normalizeEmail()` `:95-97` |
| 8.8 | Không tiết lộ "email tồn tại" qua message khác message "sai mật khẩu" | `AuthController.java:89` message chung cho mọi `AuthenticationException` |

Chi tiết nợ bảo mật: [`AI_SECURITY.md`](AI_SECURITY.md).

## 9. Error handling

| # | Luật | Bằng chứng |
|---|---|---|
| 9.1 | Lỗi trả **RFC 9457 Problem Details**, content-type `application/problem+json` | `application.yaml:7-9` `spring.mvc.problemdetails.enabled: true` |
| 9.2 | Chỉ dùng 4 exception nghiệp vụ đã có | `common/error/`: `ResourceNotFoundException`, `ResourceConflictException`, `InvalidRequestException`, `AuthenticationFailedException` |
| 9.3 | **Không** tạo exception class mới khi 4 class trên đủ dùng | VD thêm `OutOfStockException` là vi phạm |
| 9.4 | Map exception → status trong `GlobalExceptionHandler`, không map trong controller | `GlobalExceptionHandler.java:52-136` |
| 9.5 | Gắn `requestId` vào mọi ProblemDetail từ MDC | `GlobalExceptionHandler.java:138-143` |
| 9.6 | Không bắt `Exception` rồi nuốt im lặng trong tầng application | **Vi phạm đã xảy ra**: `PublicProductAttributeQueryService.java:58-60,105-107` |
| 9.7 | Không trả entity/exception message chứa thông tin nội bộ ra ngoài | `GlobalExceptionHandler.java:114-117` message chung cho `DataIntegrityViolationException` |

**Bảng tra status:**

| Exception | HTTP | Handler |
|---|---|---|
| `MethodArgumentNotValidException` | 400 | `GlobalExceptionHandler.java:29` (override) |
| `InvalidRequestException` | 400 | `:80` |
| `ResourceNotFoundException` | 404 | `:52` |
| `AuthenticationFailedException` | 401 | `:94` |
| `ResourceConflictException` | 409 | `:66` |
| `DataIntegrityViolationException` | 500 | `:108` |
| `Exception` (catch-all) | 500 | `:123` |
| Không xác thực | 401 | `ApiAuthenticationEntryPoint.java:30` |
| Không đủ quyền | 403 | `ApiAccessDeniedHandler.java:30` |

## 10. Migration

| # | Luật | Bằng chứng |
|---|---|---|
| 10.1 | Đặt tại `homestore-api/src/main/resources/db/migration/` | `application.yaml:21` |
| 10.2 | Tên `V<version>__<description>.sql`, snake_case | `validate-migration-naming: true` `application.yaml:24` |
| 10.3 | **Bất biến sau khi apply.** Sai ⇒ viết `V<n+1>` | `docs/database-migrations.md:32` |
| 10.4 | Version kế tiếp = **14** (đã dùng V1–V13) | 13 file trong thư mục |
| 10.5 | Mỗi migration dùng `GO` sau mỗi batch DDL | `V5:37,41`, `V8:23,26,42,45` |
| 10.6 | Đặt tên constraint rõ ràng, dùng prefix bảng: `PK_`, `FK_`, `UX_`, `CK_`, `IX_`, `DF_` | VD `UX_products_slug`, `CK_products_status` |
| 10.7 | Mọi enum cột phải có `CHECK` constraint | `V5:28`, `V7:12`, `V8:16`, `V11:16` |
| 10.8 | FK cột `BIGINT` dùng `BIGINT` (không `INT`) để khớp `IDENTITY(1,1)` | `V5:2,3,4` |
| 10.9 | Timestamp dùng `DATETIME2(3)` + `SYSUTCDATETIME()` default | `V5:12-13` |
| 10.10 | Không dùng `schema.sql`/`data.sql` song song Flyway | `docs/database-migrations.md:41` |

## 11. Frontend

| # | Luật | Bằng chứng |
|---|---|---|
| 11.1 | Path alias duy nhất `@/*` → `./src/*`. Ưu tiên alias hơn `../` | `tsconfig.json:21-23` |
| 11.2 | `"strict": true` — không được nới. `strictNullChecks` đang bật ngầm | `tsconfig.json:7` |
| 11.3 | **Không dùng `any`.** Dùng type guard `isRecord()` + `as unknown` | `lib/auth/client.ts:47,66`; grep `any` → 0 kết quả |
| 11.4 | Gọi API **client-side** qua prefix `/api/backend/*` (đi qua rewrite) | `lib/auth/client.ts:9` |
| 11.5 | Gọi API **server-side** dùng `${HOMESTORE_API_ORIGIN}/api/v1/*` trực tiếp | `lib/auth/server.ts:33`, `features/catalog/data/catalog-api.ts:22` |
| 11.6 | Mọi fetch cần cookie phải có `credentials: 'include'` | 48 chỗ |
| 11.7 | Mọi write phải lấy CSRF qua `getCsrfToken()` và gắn `[csrf.headerName]` | `lib/auth/client.ts:102`, `admin-product-api.ts:160` |
| 11.8 | Cart request phải gửi header `X-Cart-Token` | `features/cart/data/cart-api.ts:26` |
| 11.9 | Xử lý lỗi API theo `ApiProblemDetail` — đọc `detail`/`errors`/`requestId` | `lib/auth/client.ts:51-100` |
| 11.10 | Style dùng design token `var(--color-*)`, không hardcode hex | `src/styles/tokens.css`, `docs/frontend-design-system.md:13` |
| 11.11 | Cấu trúc feature: `model/` (type) · `data/` (API) · `components/` (UI) | VD `features/catalog/` |
| 11.12 | Component UI primitive lấy từ `components/ui/index.ts` (barrel) | `docs/frontend-design-system.md:66-72` |

## 12. Test

| # | Luật | Bằng chứng |
|---|---|---|
| 12.1 | Test đặt tại `homestore-api/src/test/java/vn/homestore/api/<context>/` | 14 file, mirror cấu trúc main |
| 12.2 | Tên file `<Feature>IntegrationTests.java` | `ProductIntegrationTests`, `AuthIntegrationTests`… |
| 12.3 | Dùng `@SpringBootTest` + `MockMvcBuilders.webAppContextSetup(context)` + `springSecurity()` | `AuthIntegrationTests.java:34,57-62` |
| 12.4 | **`@Transactional` trên class** để rollback sau mỗi test | `AuthIntegrationTests.java:35`, `ProductAttributeIntegrationTests.java:45` |
| 12.5 | Phải `.addFilters(correlationFilter)` trong `setUp()` | `AuthIntegrationTests.java:59`, `FoundationTests.java:36-38` |
| 12.6 | Admin endpoint test phải `@WithMockUser(roles = "ADMIN")` + `.with(csrf())` | `ProductAttributeIntegrationTests.java:435` |
| 12.7 | Assert bằng AssertJ `assertThat(...)` | `FoundationTests.java:19,45` |
| 12.8 | **Không** thêm `@Disabled` mà không ghi lý do trong `AI_CURRENT_STATE.md` | Grep `@Disabled` → 0 kết quả |
| 12.9 | Không thêm test mới nếu chưa có SQL Server chạy được | Xem mục "Chưa verify" trong `AI_CURRENT_STATE.md` |

## 13. Dependency

| # | Luật | Bằng chứng |
|---|---|---|
| 13.1 | Thêm dependency backend phải khai báo `<scope>` rõ ràng | `pom.xml:63-67,72,77,82,86` |
| 13.2 | Chỉ dependency `runtime` được đặt trong `src/main/java` không import | `mssql-jdbc`, `spring-boot-devtools` |
| 13.3 | Frontend chỉ có 3 runtime dep: `next`, `react`, `react-dom` | `package.json:14-18` |
| 13.4 | Không thêm UI library / state manager / HTTP client mà không có quyết định kiến trúc ghi ở `AI_CHANGELOG.md` | Không có sẵn |
| 13.5 | Không dùng `clsx`/`tailwind-merge` — `cn()` tự viết | `lib/utils/cn.ts:3-5` |

## 14. NEVER

Danh sách ngắn, tuyệt đối. Vi phạm = regression.

| # | NEVER | Lý do |
|---|---|---|
| N1 | **NEVER** sửa/xoá migration `V<n>__*.sql` đã apply | Mất tính bất biến schema; DB đã chạy sẽ lệch |
| N2 | **NEVER** đặt `spring.jpa.hibernate.ddl-auto` khác `none` | Hibernate đè schema, phá Flyway history |
| N3 | **NEVER** bỏ `clean-disabled: true` | Cho phép xoá toàn bộ DB |
| N4 | **NEVER** commit secret, password, token, `.env` thật | `.gitignore` root `:2-4` chặn; bypass = lộ |
| N5 | **NEVER** hardcode mật khẩu/email tài khoản trong source | Đã xảy ra — `AdminAccountInitializer.java:18-19` |
| N6 | **NEVER** bật CORS wildcard `allowedOrigins("*")` | `docs/backend-architecture.md:64` |
| N7 | **NEVER** thêm endpoint mà không khai báo trong `SecurityConfig` | `anyRequest().denyAll()` ⇒ 403 |
| N8 | **NEVER** trả JPA entity thẳng từ controller | Lộ cấu trúc DB, vi phạm `docs/backend-architecture.md:22` |
| N9 | **NEVER** dùng `double`/`float`/`long` cho tiền | Mất chính xác số học |
| N10 | **NEVER** hardcode hex/magic pixel trong component feature | Phá design system (`docs/frontend-design-system.md:75`) |
| N11 | **NEVER** nuốt exception im lặng (`catch { return List.of(); }`) | Giấu lỗi; đã xảy ra ở `PublicProductAttributeQueryService.java:58,105` |
| N12 | **NEVER** dùng `findAll()` rồi filter trong vòng lặp ở tầng application | Phá hiệu năng; đã xảy ra ở `PublicProductService.java:118` |
| N13 | **NEVER** đổi port `18080` hoặc prefix `/api/backend/` một vế | Hỏng toàn bộ frontend↔backend |
| N14 | **NEVER** sửa code để khớp một tài liệu cũ đã lỗi thời | Sửa tài liệu, không sửa code theo docs sai |
| N15 | **NEVER** thêm migration có version ≤ 13 | Đã apply hết rồi |
| N16 | **NEVER** dùng `setState` đồng bộ trong `useEffect` | Lint rule `react-hooks/set-state-in-effect` đang fail 10 chỗ |
| N17 | **NEVER** thêm role mới mà không thêm `CHECK` constraint migration | DB nhận giá trị lạ |
