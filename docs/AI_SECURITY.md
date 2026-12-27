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
| 6b | GET | `/api/v1/images/*` | `permitAll`; tên tệp phải khớp `[0-9a-f]{32}-(1200\|600\|200).(webp\|jpg)` | — |
| 6c | GET | `/api/v1/banners` | `permitAll`; chỉ trả banner đang tới ngày hiện | — |
| 6d | GET | `/api/v1/articles`, `/api/v1/articles/*` | `permitAll`; bài hẹn ngày chưa tới thì 404 | — |
| 6d2 | GET | `/api/v1/news` | `permitAll`; trang tin xếp sẵn, không có số lượt đọc | — |
| 6d3 | POST | `/api/v1/articles/*/views` | `permitAll`, cần CSRF; chỉ cộng một lượt đọc, không lưu người đọc. Chưa giới hạn số lần gọi, giống 6g | — |
| 6e | GET | `/api/v1/promotions` | `permitAll`; chỉ trả tên và ngày cuối của đợt đang chạy |
| 6e | GET | `/api/v1/shop` | `permitAll`; không có tài khoản ngân hàng | — |
| 6f | GET | `/api/v1/home` | `permitAll`; thứ tự các phần, nhóm có khối, món bán chạy (không có số bán) | — |
| 6g | POST | `/api/v1/products/*/views` | `permitAll`, cần CSRF; chỉ cộng một lượt xem, không lưu người xem. Chưa giới hạn số lần gọi, nên lượt xem chỉ dùng để xếp khối, không hiện cho khách | — |
| 7 | ANY | `/api/v1/cart`, `/api/v1/cart/**` | `permitAll` | 121 |
| 8 | POST | `/api/v1/checkout` | `permitAll` | 122 |
| 8b | GET | `/api/v1/checkout/item` | `permitAll`; chỉ trả giá và số còn của một loại đang bán | — |
| 9 | POST | `/api/v1/orders/lookup` | `permitAll` (cần mã đơn + SĐT) | — |
| 10 | GET | `/api/v1/orders/**` | `authenticated` (chỉ chủ đơn) | — |
| 11a | GET | `/api/v1/admin/goods/**`, `categories/**`, `brands/**` | Mọi người của shop; các form của nhiều phần cùng đọc, không có giá nhập | — |
| 11b | ANY | `/api/v1/admin/images` | Chủ shop hoặc `GOODS`, `CATEGORIES`, `NEWS`, `BANNERS` | — |
| 11c | ANY | `/api/v1/admin/orders/**` | Chủ shop hoặc `ORDERS` | — |
| 11d | ANY | `/api/v1/admin/customers/**` | Chủ shop hoặc `CUSTOMERS` | — |
| 11e | ANY | `/api/v1/admin/goods/**`, `products/**`, `attributes/**`, `brands/**`, `inventory/**` | Chủ shop hoặc `GOODS` | — |
| 11f | ANY | `/api/v1/admin/categories/**` | Chủ shop hoặc `CATEGORIES` | — |
| 11g | ANY | `/api/v1/admin/articles/**` | Chủ shop hoặc `NEWS` | — |
| 11h | ANY | `/api/v1/admin/banners/**`, `/api/v1/admin/home` | Chủ shop hoặc `BANNERS` | — |
| 11i | ANY | `/api/v1/admin/promotions/**` | Chủ shop hoặc `PROMOTIONS` | — |
| 11k | ANY | `/api/v1/admin/sales` | Chủ shop hoặc `SALES` | — |
| 11 | ANY | `/api/v1/admin/**` còn lại: `shop`, `staff`, `changes` và mọi thứ mới | `hasRole("ADMIN")` | — |
| 12 | GET / PUT | `/api/v1/auth/me`; `/api/v1/auth/profile`, `/api/v1/auth/password` | `authenticated` | — |
| 13 | **ANY** | **mọi thứ khác** | **`denyAll`** | 127 |

### 2.0 Phiên đăng nhập của người làm (2026-12-26)

- `ActiveAccountFilter` đọc lại tài khoản ở mỗi request (trừ `/api/v1/images/`). Bị khóa hoặc `credentials_version` đổi ⇒ hủy phiên; quyền đổi ⇒ dùng quyền mới ngay.
- Tự đổi mật khẩu thì phiên đang dùng còn, các phiên khác bị thoát. Chủ shop cấp mật khẩu tạm thì mọi phiên của người đó bị thoát.
- `must_change_password = true` ⇒ `SignedInUser` không có quyền nào; chỉ gọi được `/auth/me` và `/auth/password`.
- Mật khẩu tạm chỉ có trong câu trả lời lúc tạo, không lưu, không ghi log.
- `LoginLimiter`: sai 5 lần với một email ⇒ 429 trong 15 phút. Ai biết email cũng có thể làm chủ shop phải đợi 15 phút; chấp nhận vì phiên đang mở không bị ảnh hưởng.
- Bảng quyền được thử đủ 38 địa chỉ × 8 phần trong `StaffIntegrationTests`.

### 2.1 Hệ quả của `denyAll()` mặc định

Fail-closed: endpoint mới không khai báo sẽ trả 403 dù code đúng. `PUT /auth/profile` và `/auth/password` từng hỏng
vì lý do này (S2, đã sửa 2026-12-23).

### 2.2 Endpoint `authenticated` nhưng còn check thủ công

`GET /api/v1/orders/my-orders` được khai `authenticated` (dòng 123), nhưng controller vẫn check lại
(`OrderController.java:38-43`) và **throw `AccessDeniedException`** (không phải `InvalidRequestException`).

`AccessDeniedException` **không** có `@ExceptionHandler` riêng trong `GlobalExceptionHandler.java:52-136`.
Nó sẽ rơi vào catch-all `handleAllUncaughtException` (`:123`) ⇒ trả **500 Internal Server Error**
thay vì 403. Nhưng vì dòng 123 chặn anonymous trước, nhánh này gần như không reachable
(trừ khi session hợp lệ nhưng user đã bị xoá khỏi DB).

**Trạng thái: OBSERVED** — dead-ish code + sai status nếu reachable.

## 3. IDOR — endpoint không giới hạn theo chủ sở hữu

### 3.1 Xem đơn hàng (S1, đã sửa 2026-12-23)

- `GET /orders/{orderNumber}`: phải đăng nhập và là chủ đơn, nếu không trả 404. Admin dùng `/admin/orders/**`.
- `POST /orders/lookup` {orderNumber, phone}: cho khách không có tài khoản. Sai mã hay sai SĐT đều trả **cùng một** 404.
  SĐT nằm trong body, không nằm trên URL.
- Còn thiếu: giới hạn số lần thử (KI-27).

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
| `POST /api/v1/auth/login` | **Có** | **Có** | 5 lần sai mỗi email, đợi 15 phút | Đã sửa 2026-12-26 |
| `POST /api/v1/cart/items` | **Có** | **Có** | **KHÔNG** | Thấp rủi ro |
| `POST /api/v1/checkout` | **Có** | **Có** | **KHÔNG** | S5 — tạo đơn hàng giả |
| `PUT /api/v1/auth/profile` | Không (nhưng bị chặn 403) | Có | — | S2 |

### 4.4 Đánh giá tổng thể

Bảo vệ CSRF **đúng và đầy đủ** cho mọi endpoint. Điểm yếu không nằm ở CSRF mà ở
**thiếu rate limit trên endpoint anonymous** (S4/S5).

## 5. Nợ bảo mật đã biết

| ID | Mức | Vấn đề | Evidence | Trạng thái |
|---|---|---|---|---|
| ~~S1~~ | — | Xem đơn chỉ bằng mã đơn | `AI_CHANGELOG.md` 2026-12-23 | **ĐÃ SỬA** |
| ~~S2~~ | — | `/auth/profile`, `/auth/password` bị chặn oan | `AI_CHANGELOG.md` 2026-12-23 | **ĐÃ SỬA** |
| ~~S3~~ | — | Mật khẩu admin trong source | `AI_CHANGELOG.md` 2026-12-23 | **ĐÃ SỬA** |
| **S4** | **TRUNG BÌNH** | Không rate limit register ⇒ đăng ký hàng loạt + account enumeration. Login đã có `LoginLimiter` (2026-12-26) | `SecurityConfig` | **Còn thiếu ở register** |
| **S5** | **TRUNG BÌNH** | `POST /api/v1/checkout` permitAll, không rate limit ⇒ tạo đơn giả hàng loạt, trừ kho thật | `SecurityConfig.java:122`, `OrderService.java:68-70` | **CONFIRMED thiếu** |
| **S6** | **TRUNG BÌNH** | Cookie session và cart token không có `Secure`/`SameSite` | `CartController.java:116-120`; `application.yaml` không có config | **CONFIRMED thiếu** |
| ~~S7~~ | — | Email cá nhân tự lên `ADMIN` | `AI_CHANGELOG.md` 2026-12-23 | **ĐÃ SỬA** |
| **S8** | **TRUNG BÌNH** | `/admin` không có server-side auth guard; render UI admin cho mọi khách | `app/admin/layout.tsx:13-19` (chỉ `<AdminShell>`); `admin-shell.tsx:28-33` chỉ check client-side | **CONFIRMED** |
| **S9** | **THẤP** | `/dev/design-system` public, không guard (chỉ `robots: noindex`) | `app/dev/design-system/page.tsx:13` | **CONFIRMED** |
| **S10** | **THẤP** | Không có security header từ Next (`next.config.ts` không khai `headers()`) | `next.config.ts:7-16` | **CONFIRMED thiếu** |
| ~~S11~~ | — | Bán lố do không khóa tồn kho | `AI_CHANGELOG.md` 2026-12-23 | **ĐÃ SỬA** |
| **S12** | **THẤP** | `cost_price` không lộ ra public DTO | `PublicProductService.java:198-209` | **ĐÃ ĐÚNG** |
| **S13** | **THẤP** | `AdminCustomerResponse` trả `totalSpent` cho admin — chỉ chủ shop và người được giao phần `CUSTOMERS` thấy | `SecurityConfig` | **ĐÃ ĐÚNG** |

### 5.1 Tài khoản admin đầu tiên

`AdminAccountInitializer` đọc `ADMIN_EMAIL`, `ADMIN_PASSWORD` (tối thiểu 12 ký tự). Chỉ tạo khi email chưa tồn tại;
không ghi đè mật khẩu, không nâng quyền tài khoản có sẵn. Bỏ trống ⇒ không làm gì.
Mật khẩu cũ vẫn còn trong lịch sử Git ⇒ coi như đã lộ, không dùng lại ở bất kỳ đâu.

### 5.2 Mã đơn hàng

`HS-{yyyyMMdd}-{6 hex}`: đoán được nếu thử đủ nhiều, nên mã đơn không bao giờ được dùng làm bằng chứng sở hữu.

## 6. Secret handling

| Nơi | Kết quả |
|---|---|
| `infrastructure/.env` | Có trên disk, **gitignored** (`.gitignore` root `:2`), **KHÔNG** đọc giá trị khi audit |
| `infrastructure/.env.example` | Chỉ placeholder `CHANGE_ME_*` |
| `homestore-web/.env.example` | Chỉ `HOMESTORE_API_ORIGIN` (không chứa secret) |
| `infrastructure/sql/bootstrap/bootstrap.sql` | Dùng placeholder `$(HOMESTORE_APP_PASSWORD)` — an toàn |
| `bootstrap.ps1` | Truyền secret qua **env var**, không qua argv (`BOOTSTRAP.md:21-23`) |

### 6.1 Secret từng nằm trong source

Email và mật khẩu admin cũ đã bỏ khỏi source và tài liệu (2026-12-23), nhưng còn trong lịch sử Git.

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
| Giới hạn đăng nhập sai | **CÓ** | `LoginLimiterTests` (3), `StaffIntegrationTests` |
| Quyền từng phần của nhân viên | **CÓ** | `StaffIntegrationTests` |
| Khóa tài khoản thì phiên đang mở hết hiệu lực | **CÓ** | `StaffIntegrationTests` |
| **Cart token của user khác không dùng được** | **GIÁN TIẾP** | `CartIntegrationTests` có scope test nhưng chưa đọc chi tiết |
| `X-Request-Id` chặn XSS trong log | **CÓ** | `FoundationTests.java:117` |

**Kết luận:** test bảo mật tập trung vào **authorization matrix**. **KHÔNG có** test nào cho
ownership/IDOR. Đây là lý do S1 tồn tại mà không ai phát hiện.

## 11. Checklist thêm endpoint mới

```text
□ 1. Thêm requestMatcher trong SecurityConfig.securityFilterChain
□ 2. Chọn đúng permitAll / authenticated / ownerOr(StaffPart) / hasRole — và XÁC NHẬN thứ tự matcher
□ 2b. Endpoint quản trị: thêm một dòng vào bảng quyền trong StaffIntegrationTests
□ 3. Endpoint cần auth? Có ownership check trong service không?
□ 4. Method POST/PUT/DELETE? Đã test với .with(csrf()) chưa?
□ 5. Anonymous-accessible? Đã cân nhắc rate limit chưa?
□ 6. Trả entity hay DTO? (KHÔNG được trả entity)
□ 7. Exception mới đã có handler chưa?
□ 8. Nhánh lỗi đã test (401 / 403 / 404 / 409 / 500)?
□ 9. Input đã validate bằng @Valid + constraint DB?
□ 10. Cập nhật bảng authorization trong docs/SECURITY.md
```
