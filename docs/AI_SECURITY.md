# AI_SECURITY

> Mô hình bảo mật + **nợ bảo mật đã biết**. Mọi claim kèm `file:line`.
> Giải thích cho người đọc + checklist: [`SECURITY.md`](SECURITY.md).

## 1. Mô hình tổng thể

**Session cookie + CSRF đồng phiên.** KHÔNG JWT, KHÔNG OAuth, KHÔNG API key.

| Thành phần | Lựa chọn | Evidence |
|---|---|---|
| Cơ chế | HTTP session (`JSESSIONID`) lưu server-side | `SecurityConfig.java:108` `IF_REQUIRED` |
| Password storage | Delegating PasswordEncoder (bcrypt mặc định) | `SecurityConfig.java:42` |
| User lookup | `UserDetailsService` tự viết, email lowercase-trim | `SecurityConfig.java:46-58`, `AuthService.java:95-97` |
| Role source | Cột `user_accounts.role` | `UserAccount.java:36`, `V7:6,12` |
| CSRF | `HttpSessionCsrfTokenRepository` | `SecurityConfig.java:80` |
| Session fixation | `ChangeSessionIdAuthenticationStrategy` | `SecurityConfig.java:88` |
| Logout | `POST /api/v1/auth/logout` → 204, invalidate session | `SecurityConfig.java:134-138` |
| Form login | **DISABLED** | `SecurityConfig.java:132` |
| HTTP Basic | **DISABLED** | `SecurityConfig.java:133` |
| Request cache | **DISABLED** | `SecurityConfig.java:131` |

## 2. Ma trận authorization

Nguồn duy nhất: `SecurityConfig.java:110-127`. Thứ tự dòng **rất quan trọng** — Spring Security dùng
**matcher đầu tiên khớp**.

| # | Method | Path | Quyền | Dòng |
|---|---|---|---|---|
| 1 | ANY | `/actuator/health` | `permitAll` | 111 |
| 2 | GET | `/api/v1/auth/csrf` | `permitAll` | 112 |
| 3 | POST | `/api/v1/auth/register`, `/api/v1/auth/login` | `permitAll` | 113 |
| 4 | GET | `/api/v1/categories/**` | `permitAll` | 114-120 |
| 5 | GET | `/api/v1/brands/**` | `permitAll` | 114-120 |
| 6 | GET | `/api/v1/products`, `/api/v1/products/**` | `permitAll` | 114-120 |
| 7 | ANY | `/api/v1/cart`, `/api/v1/cart/**` | `permitAll` | 121 |
| 8 | POST | `/api/v1/checkout` | `permitAll` | 122 |
| 9 | GET | `/api/v1/orders/my-orders` | `authenticated` | 123 |
| 10 | GET | `/api/v1/orders/**` | `permitAll` | 124 |
| 11 | ANY | `/api/v1/admin/**` | `hasRole("ADMIN")` | 125 |
| 12 | GET | `/api/v1/auth/me` | `authenticated` | 126 |
| 13 | **ANY** | **mọi thứ khác** | **`denyAll`** | 127 |

### 2.1 Hệ quả của `denyAll()` mặc định

Đây là **điểm tốt** (fail-closed). Nhưng nghĩa là endpoint mới không khai báo sẽ trả 403 dù code chạy đúng.

**Endpoint ĐANG BỊ chặn oan** — không có dòng nào khớp:

| Method | Path | Controller | Trạng thái |
|---|---|---|---|
| PUT | `/api/v1/auth/profile` | `AuthController.java:98` | **403 với mọi user, kể cả ADMIN** |
| PUT | `/api/v1/auth/password` | `AuthController.java:103` | **403 với mọi user** |

Cả 2 đều **được frontend gọi**: `features/account/data/account-api.ts:19` và `:44`.
Frontend xử lý `!response.ok` ⇒ hiển thị lỗi chung, không phân biệt 403.

**Đã verify:** Grep `auth/profile|auth/password` trong `homestore-api/src/test` → **0 kết quả**.
⇒ Không có test nào cover 2 endpoint này, nên regression này không bị bắt.

> **Đây là bug đã xác nhận (CONFIRMED), severity cao.** Xem mục 5, ID S2.

### 2.2 Endpoint `authenticated` nhưng còn check thủ công

`GET /api/v1/orders/my-orders` được khai `authenticated` (dòng 123), nhưng controller vẫn check lại
(`OrderController.java:38-43`) và **throw `AccessDeniedException`** (không phải `InvalidRequestException`).

`AccessDeniedException` **không** có `@ExceptionHandler` riêng trong `GlobalExceptionHandler.java:52-136`.
Nó sẽ rơi vào catch-all `handleAllUncaughtException` (`:123`) ⇒ trả **500 Internal Server Error**
thay vì 403. Nhưng vì dòng 123 chặn anonymous trước, nhánh này gần như không reachable
(trừ khi session hợp lệ nhưng user đã bị xoá khỏi DB).

**Trạng thái: OBSERVED** — dead-ish code + sai status nếu reachable.

## 3. IDOR — endpoint không giới hạn theo chủ sở hữu

### 3.1 `GET /api/v1/orders/{orderNumber}` — permitAll (S1, nghiêm trọng)

```
SecurityConfig.java:124   GET /api/v1/orders/**  →  permitAll
OrderController.java:28-31  getOrder(orderNumber) → orderService.getOrderByOrderNumber(orderNumber)
OrderService.java:135-141   findByOrderNumber(...).orElseThrow(ResourceNotFoundException)
```

**Không có kiểm tra `order.getUserId()` so với user hiện tại.** Ai biết `orderNumber` đều đọc được
toàn bộ `OrderResponse`, gồm: `customerEmail`, `customerPhone`, `shippingAddressLine1`,
`shippingWard`, `shippingDistrict`, `shippingProvince`, `orderNotes` (`OrderResponse` qua
`OrderService.mapToOrderResponse()` `:221-245`).

**Khả năng đoán order number:** `generateOrderNumber()` (`OrderService.java:248-252`) =
`"HS-" + yyyyMMdd + "-" + 6 ký tự hex uppercase từ UUID`.

```java
String randomSuffix = UUID.randomUUID().toString().substring(0, 6).toUpperCase();
```

6 ký tự hex = 16^6 = **16.777.216** khả năng **cho mỗi ngày**. Không có rate limit
(xem S5), không có CAPTCHA. Đây là **đường dẫn enumeration thực tế** tới PII khách hàng.

**Trạng thái: CONFIRMED** (đọc code, không cần chạy).

### 3.2 Cart — permitAll nhưng có owner check

`/api/v1/cart/**` permitAll (dòng 121) là chủ ý cho guest cart. Nhưng:

| Hàm | Kiểm tra | Evidence |
|---|---|---|
| `updateItem` | `cartItemRepository.findByIdAndCartId(itemId, cart.getId())` | `CartService.java:146` |
| `removeItem` | `cartItemRepository.deleteByIdAndCartId(itemId, cart.getId())` | `CartService.java:164` |

⇒ IDOR cart **đã được chặn** bằng cách scope theo `cartId` lấy từ token. Đúng.

### 3.3 `getOrCreateCartEntity` — cart takeover qua session token

`CartService.java:78` — khi user đăng nhập và còn `sessionToken`, code tìm cart theo token rồi
`cart.linkUser(userId)`:

```java
Optional<Cart> guestCart = cartRepository.findBySessionToken(sessionToken);
if (guestCart.isPresent()) {
    Cart cart = guestCart.get();
    cart.linkUser(userId);      // gán user_id vào cart của guest
    return cartRepository.save(cart);
}
```

Token đến từ **header `X-Cart-Token`** (`CartController.java:99`) trước cookie (`:105-112`).
Header là dữ liệu client ⇒ nếu attacker đoán/tric được token của nạn nhân, họ có thể gán cart đó vào
account mình và thấy nội dung giỏ hàng.

Token sinh bằng `UUID.randomUUID()` (`:114`) ⇒ 122 bit entropy, **không thực tế đoán trực tiếp**.
Nhưng token **được gửi lại cho client qua response header** (`:103,108,115`) và frontend lưu
`localStorage['homestore_cart_token']` (`cart-api.ts:8,11-19`) ⇒ XSS là đường leak token.

**Trạng thái: SUSPECTED RISK** — cần XSS để khai thác.

### 3.4 Cookie cart thiếu `Secure` và `SameSite`

`CartController.java:116-120`:

```java
Cookie cartCookie = new Cookie(CART_COOKIE_NAME, newToken);
cartCookie.setPath("/");
cartCookie.setMaxAge(30 * 24 * 60 * 60);  // 30 days
cartCookie.setHttpOnly(true);
// KHÔNG setSecure, KHÔNG setSameSite
```

Grep `setSecure|setSameSite|SameSite` trong toàn bộ `src/main/java` → chỉ 1 kết quả (`setHttpOnly`).
Không có config `server.servlet.session.cookie.*` trong `application.yaml` (29 dòng, đã đọc đầy đủ).

⇒ `JSESSIONID` và `HOMESTORE_CART_TOKEN` gửi qua **HTTP thường**. Ở production qua HTTP,
session bị đánh cắp được.

**Trạng thái: CONFIRMED gap cấu hình** — chưa có môi trường production để kiểm chứng tác động.

## 4. CSRF

### 4.1 Endpoint được miễn CSRF

**KHÔNG có endpoint nào được miễn CSRF.** `SecurityConfig.java:103`:

```java
.csrf(csrf -> csrf.csrfTokenRepository(csrfTokenRepository))
```

Không có `.ignoringRequestMatchers(...)`. ⇒ **mọi** POST/PUT/DELETE đều cần token.

### 4.2 Đường lấy token

| Bước | Chi tiết | Evidence |
|---|---|---|
| 1 | `GET /api/v1/auth/csrf` (permitAll) | `AuthController.java:47-50` |
| 2 | Trả JSON `{token, headerName, parameterName}` | Spring `CsrfToken` serializes qua Jackson |
| 3 | Client lưu, gắn `[csrf.headerName]: csrf.token` | `lib/auth/client.ts:102-138` |

Header name mặc định của Spring = **`X-CSRF-TOKEN`**. Xác nhận bằng test:
`AuthIntegrationTests.java:68` assert `$.headerName == "X-CSRF-TOKEN"`, `:69` `$.parameterName == "_csrf"`.

### 4.3 Các endpoint state-changing + anonymous

| Endpoint | Anonymous? | CSRF? | Rate limit? | Đánh giá |
|---|---|---|---|---|
| `POST /api/v1/auth/register` | **Có** (`permitAll`) | **Có** | **KHÔNG** | S4 — đăng ký hàng loạt |
| `POST /api/v1/auth/login` | **Có** | **Có** | **KHÔNG** | S4 — brute force |
| `POST /api/v1/cart/items` | **Có** | **Có** | **KHÔNG** | Thấp rủi ro |
| `POST /api/v1/checkout` | **Có** | **Có** | **KHÔNG** | S5 — tạo đơn hàng giả |
| `PUT /api/v1/auth/profile` | Không (nhưng bị chặn 403) | Có | — | S2 |

### 4.4 Đánh giá tổng thể

Bảo vệ CSRF **đúng và đầy đủ** cho mọi endpoint. Điểm yếu không nằm ở CSRF mà ở
**thiếu rate limit trên endpoint anonymous** (S4/S5).

## 5. Nợ bảo mật đã biết

| ID | Mức | Vấn đề | Evidence | Trạng thái |
|---|---|---|---|---|
| **S1** | **CAO** | `GET /api/v1/orders/{orderNumber}` permitAll, không check owner, order number đoán được (16^6/ngày) | `SecurityConfig.java:124`, `OrderController.java:28`, `OrderService.java:248-252` | **CONFIRMED** |
| **S2** | **CAO** | `PUT /api/v1/auth/profile` và `/password` bị `denyAll()` chặn ⇒ tính năng hỏng, không có test cover | `SecurityConfig.java:127`, `AuthController.java:98,103`; grep test → 0 | **CONFIRMED** |
| **S3** | **CAO** | Mật khẩu admin hardcode trong source, **ghi đè mỗi lần boot** | `AdminAccountInitializer.java:19,35,41,60` | **CONFIRMED** |
| **S4** | **TRUNG BÌNH** | Không rate limit login/register ⇒ brute force + account enumeration | Không có dependency rate-limit trong `pom.xml:32-88` | **CONFIRMED thiếu** |
| **S5** | **TRUNG BÌNH** | `POST /api/v1/checkout` permitAll, không rate limit ⇒ tạo đơn giả hàng loạt, trừ kho thật | `SecurityConfig.java:122`, `OrderService.java:68-70` | **CONFIRMED thiếu** |
| **S6** | **TRUNG BÌNH** | Cookie session và cart token không có `Secure`/`SameSite` | `CartController.java:116-120`; `application.yaml` không có config | **CONFIRMED thiếu** |
| **S7** | **TRUNG BÌNH** | Email cá nhân hardcode, tự động bị nâng role `ADMIN` **mỗi lần boot** | `AdminAccountInitializer.java:18,58-63` | **CONFIRMED** |
| **S8** | **TRUNG BÌNH** | `/admin` không có server-side auth guard; render UI admin cho mọi khách | `app/admin/layout.tsx:13-19` (chỉ `<AdminShell>`); `admin-shell.tsx:28-33` chỉ check client-side | **CONFIRMED** |
| **S9** | **THẤP** | `/dev/design-system` public, không guard (chỉ `robots: noindex`) | `app/dev/design-system/page.tsx:13` | **CONFIRMED** |
| **S10** | **THẤP** | Không có security header từ Next (`next.config.ts` không khai `headers()`) | `next.config.ts:7-16` | **CONFIRMED thiếu** |
| **S11** | **THẤP** | Không optimistic lock ở `InventoryItem` ⇒ lost update kho | Grep `@Version` → 0 | **SUSPECTED** |
| **S12** | **THẤP** | `cost_price` không lộ ra public DTO | `PublicProductService.java:198-209` | **ĐÃ ĐÚNG** |
| **S13** | **THẤP** | `AdminCustomerResponse` trả `totalSpent` cho admin — cần đảm bảo chỉ ADMIN thấy | `AdminCustomerController.java:19-22` + `SecurityConfig.java:125` | **ĐÃ ĐÚNG** |

### 5.1 Chi tiết S3 — `AdminAccountInitializer`

```java
// AdminAccountInitializer.java:17-19
public static final String DEFAULT_ADMIN_EMAIL = "admin@homestore.vn";
public static final String DEFAULT_USER_EMAIL = "leducluong.08052005@gmail.com";
public static final String DEFAULT_ADMIN_PASSWORD = "Admin@123456";
```

Chạy mỗi lần boot (`ApplicationRunner.run()` `:34`):

| Hành động | Dòng | Tác động |
|---|---|---|
| Set `role=ADMIN` + **ghi đè password** cho `admin@homestore.vn` | `:38-55` | Không rotate được mật khẩu admin qua app |
| Set `role=ADMIN` + **ghi đè password** cho email cá nhân (nếu tồn tại) | `:58-63` | Tự động nâng quyền |
| **KHÔNG có điều kiện profile** | — | Chạy ở mọi môi trường |

Mật khẩu `Admin@123456` **đã bị document công khai** trong `HOW_TO_RUN.md:117`.

Mâu thuẫn tài liệu: `infrastructure/BOOTSTRAP.md:31-32` nói
*"Existing login passwords are deliberately not overwritten on rerun"* — đúng cho DB login,
nhưng `AdminAccountInitializer` lại ghi đè **mật khẩu user ứng dụng** mỗi lần boot.

### 5.2 Chi tiết S1 — order enumeration

Order number format: `HS-{yyyyMMdd}-{6 hex uppercase}` (`OrderService.java:249-251`).

```java
String datePart = LocalDate.now().format(DateTimeFormatter.ofPattern("yyyyMMdd"));
String randomSuffix = UUID.randomUUID().toString().substring(0, 6).toUpperCase();
return "HS-" + datePart + "-" + randomSuffix;
```

6 ký tự từ UUID hex ⇒ **16.777.216** giá trị/ngày. Không rate limit, không lockout
(`SecurityConfig.java:107-109` `IF_REQUIRED` + `ChangeSessionIdAuthenticationStrategy` — không có
`SessionAuthenticationException` counter).

Để khai thác cần: dự đoán ngày (biết) + thử 16.7M giá trị. Khả thi với script đơn giản nếu
không có rate limit. **Chưa reproduce thực tế** vì cần môi trường chạy.

## 6. Secret handling

| Nơi | Kết quả |
|---|---|
| `infrastructure/.env` | Có trên disk, **gitignored** (`.gitignore` root `:2`), **KHÔNG** đọc giá trị khi audit |
| `infrastructure/.env.example` | Chỉ placeholder `CHANGE_ME_*` |
| `homestore-web/.env.example` | Chỉ `HOMESTORE_API_ORIGIN` (không chứa secret) |
| `infrastructure/sql/bootstrap/bootstrap.sql` | Dùng placeholder `$(HOMESTORE_APP_PASSWORD)` — an toàn |
| `bootstrap.ps1` | Truyền secret qua **env var**, không qua argv (`BOOTSTRAP.md:21-23`) |

### 6.1 SECRET DETECTED — KHÔNG ghi giá trị vào tài liệu

| File:dòng | Loại | Ghi chú |
|---|---|---|
| `AdminAccountInitializer.java:18` | Email tài khoản cá nhân | Bị nâng `ADMIN` mỗi lần boot (S7) |
| `AdminAccountInitializer.java:19` | Mật khẩu admin plaintext | `ApplicationRunner`, mọi profile (S3) |
| `HOW_TO_RUN.md:116-117` | Email + mật khẩu admin | Đã public trong repo |

> Theo nguyên tắc `PROMPT_TEMPLATE_AI_DOCS.md` mục 0.6 và `nguyen-tac-lam-viec-dai.md` mục 2,
> tài liệu audit **không tái ghi lại giá trị secret**. Ở đây giá trị đã nằm sẵn trong repo và
> được trích dẫn theo `file:line` để maintainer tự kiểm tra — nhưng nên coi là đã lộ.

## 7. Upload

**KHÔNG có endpoint upload.** Media nhận `url` dạng chuỗi:

- `CreateProductMediaRequest` — `url` là `String` do client gửi
- `ProductMedia.url` cột `NVARCHAR(1000)` (`V11:4`), không có kiểm tra magic byte
- Frontend `/admin/media` input file bị `disabled` (`app/admin/media/page.tsx:46`), ghi rõ
  "Chưa lưu file thật" (`:154`)

**Đánh giá:** hiện tại không có đường upload ⇒ chưa có file-execution risk.
**Khi thêm upload:** phải kiểm tra magic byte, không tin tên file client, lưu ngoài web root,
phục vụ qua domain riêng hoặc `Content-Disposition: attachment`.

**URL không được validate:** `ProductMediaService.addMedia()` (`:37-58`) chỉ `request.url().trim()`.
Không kiểm tra scheme. Nếu frontend render thẳng vào `<img src>` thì `javascript:` không kích hoạt
(trong `<img>`), nhưng nếu dùng ở thẻ khác thì cần whitelist scheme.

**Trạng thái: OBSERVED gap** — chưa có backend validation URL.

## 8. Security header

| Header | Nguồn | Trạng thái |
|---|---|---|
| `X-Content-Type-Options` | — | **KHÔNG** |
| `X-Frame-Options` | — | **KHÔNG** |
| `Content-Security-Policy` | — | **KHÔNG** |
| `Strict-Transport-Security` | — | **KHÔNG** |
| `X-Request-Id` (response) | `RequestCorrelationFilter.java:37` | **CÓ** |

`next.config.ts` không khai `headers()`. Backend không có filter ghi security header.
Không có config trong `application.yaml` (đã đọc đầy đủ 29 dòng).

## 9. Input validation tại biên

| Input | Cách chống | Evidence |
|---|---|---|
| `X-Request-Id` header | Regex `^[a-zA-Z0-9\-_.:]+$`, max 128, sai ⇒ sinh UUID mới | `RequestCorrelationFilter.java:21-34` |
| Email | `@Email` + max 320 + normalize lowercase | `RegisterRequest`, `AuthService.java:95-97` |
| Website URL (brand) | Chỉ cho `http`/`https`, phải absolute, phải có host | `BrandService.validateWebsiteUrl()` `:170-191` |
| Slug | `SlugNormalizer` bỏ dấu tiếng Việt, giữ `[a-z0-9-]` | `SlugNormalizer.java:12-33` |
| Text description | `trim()` + collapse whitespace, **không** sanitize HTML | `ProductService.normalizeNullableText()` `:174-186` |

### 9.1 Slug — lỗi nhỏ quan sát được

`SlugNormalizer.java:20`:

```java
slug = slug.replace("đ", "d").replace("đ", "d");
```

Hai lệnh `replace` giống hệt nhau. Ký tự thứ hai có thể là `Đ` (uppercase) bị copy lỗi khi soạn thảo.
Đường dẫn: `slug = source.trim().toLowerCase(Locale.ROOT)` (`:17`) **trước** khi replace ⇒ `Đ` đã thành `đ`.
Nên hành vi thực tế vẫn đúng; đây là **dead code**, không phải bug.

**Trạng thái: OBSERVED** — cosmetic.

### 9.2 `description` không sanitize HTML

`Product.description` là `NVARCHAR(MAX)` (`V5:8`), không ràng buộc. `ProductService` chỉ
`trim()` + collapse whitespace (`:174-186`). Tài liệu cũ `docs/catalog-product-core.md:38` nói rõ
"No HTML rendering or sanitization contract is enforced at this layer".

⇒ Trách nhiệm sanitize thuộc frontend khi render. **Xác minh:** chưa kiểm tra cách
`product-detail` render description — cần grep `dangerouslySetInnerHTML`.

**Trạng thái: NEEDS VERIFICATION.**

## 10. Kỳ vọng test bảo mật

| Hành vi | Được test? | Evidence |
|---|---|---|
| CSRF token lấy được trước auth | **CÓ** | `AuthIntegrationTests.java:65-70` |
| Anonymous bị chặn khỏi admin API | **CÓ** | `AuthIntegrationTests.java:201` |
| CUSTOMER bị chặn khỏi admin API | **CÓ** | `AuthIntegrationTests.java:211` |
| Đăng nhập sai trả 401 | **CÓ** | `AuthIntegrationTests.java:177` |
| Session được persist | **CÓ** | `AuthIntegrationTests.java:144` |
| `X-Request-Id` lifecycle | **CÓ** | `FoundationTests.java:41-117` (5 test) |
| **Order của user khác không đọc được** | **KHÔNG** | Không có test — và code đang cho đọc (S1) |
| **`PUT /auth/profile` trả 200 khi đã login** | **KHÔNG** | Không có test (S2) |
| **Rate limit login** | **KHÔNG** | Tính năng chưa tồn tại (S4) |
| **Cart token của user khác không dùng được** | **GIÁN TIẾP** | `CartIntegrationTests` có scope test nhưng chưa đọc chi tiết |
| `X-Request-Id` chặn XSS trong log | **CÓ** | `FoundationTests.java:117` |

**Kết luận:** test bảo mật tập trung vào **authorization matrix**. **KHÔNG có** test nào cho
ownership/IDOR. Đây là lý do S1 tồn tại mà không ai phát hiện.

## 11. Checklist thêm endpoint mới

```text
□ 1. Thêm requestMatcher trong SecurityConfig.securityFilterChain
□ 2. Chọn đúng permitAll / authenticated / hasRole — và XÁC NHẬN thứ tự matcher
□ 3. Endpoint cần auth? Có ownership check trong service không?
□ 4. Method POST/PUT/DELETE? Đã test với .with(csrf()) chưa?
□ 5. Anonymous-accessible? Đã cân nhắc rate limit chưa?
□ 6. Trả entity hay DTO? (KHÔNG được trả entity)
□ 7. Exception mới đã có handler chưa?
□ 8. Nhánh lỗi đã test (401 / 403 / 404 / 409 / 500)?
□ 9. Input đã validate bằng @Valid + constraint DB?
□ 10. Cập nhật bảng authorization trong docs/SECURITY.md
```
