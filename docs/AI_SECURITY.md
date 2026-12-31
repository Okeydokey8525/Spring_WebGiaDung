# AI_SECURITY
> Mô hình bảo mật + **nợ bảo mật đã biết**. Mọi claim kèm `file:line`.
> Giải thích cho người đọc + checklist: [`SECURITY.md`](SECURITY.md).

## Xác thực hai lớp cho cửa hàng

- `SecurityConfig.java` cho phép POST `/api/v1/auth/login/verify` trước khi đăng nhập, bắt buộc CSRF. `AuthController.java` lưu thử thách tối đa 5 phút trong phiên và chỉ ghi ngữ cảnh đăng nhập khi hoàn tất. `/api/v1/auth/mfa` và hai thao tác cài đặt chỉ dành cho `ADMIN` hoặc `STAFF` đã đăng nhập.
- `MfaService.java` xác nhận mật khẩu hiện tại khi mở cài đặt, yêu cầu mã từ điện thoại đang dùng hoặc xác thực lớp hai trong 5 phút gần nhất khi ghép lại, và giới hạn thử theo tài khoản. `MfaCodes.java` dùng TOTP 6 chữ số, bước 30 giây và dung sai một bước. SQL khóa hàng tài khoản khi nhận mã để tránh dùng lại.
- `V41__add_staff_mfa.sql` và `MfaCodes.java` lưu khóa đã mã hóa AES-GCM với `HOMESTORE_MFA_KEY` và giá trị băm của các mã khôi phục ngẫu nhiên. Giữ khóa máy chủ ổn định khi khởi động lại và sao lưu khóa riêng khỏi SQL. Phản hồi chứa QR, khóa cài và mã khôi phục đặt `no-store`.
- `MfaService.java` tăng phiên bản thông tin xác thực khi dùng mã khôi phục hoặc cài thiết bị mới. `ActiveAccountFilter.java` thu hồi các phiên cũ. `StaffService.java` giữ lớp xác thực khi cấp lại mật khẩu tạm.
- `homestore-web/src/app/admin/security/page.tsx` là màn hình cài đặt theo từng tài khoản. Hạ tầng công khai vẫn cần xác minh HTTPS, bảo vệ kho khóa, giới hạn tại proxy và giám sát.

## Đặt lại sau xác minh danh tính

- `V42__add_verified_staff_mfa_recovery.sql:20` yêu cầu quyền quản lý SQL và thông tin người xác minh, mã hồ sơ, hình thức xác minh. Cấp mã giới hạn 15 phút, thu hồi mã đang mở trước đó và tăng `credentials_version`. Tài khoản đích phải hoạt động, đã bật MFA và dùng mật khẩu chính thức.
- `AuthController.java:150` nhận mã cấp sau mật khẩu đúng trong cùng phiên thử thách có CSRF. `AuthController.java:163` yêu cầu thêm OTP hợp lệ từ khóa mới và chỉ trả bộ mã dự phòng mới. Cả hai dùng giới hạn theo tài khoản và địa chỉ mạng, đặt `no-store`, giữ người gọi ngoài admin cho đến khi đăng nhập lại.
- `MfaService.java:102` và `MfaResetRepository.java` ghi hoàn tất, thay khóa và mã dự phòng trong cùng giao dịch. Điều kiện về hạn, tài khoản và phiên bản thông tin xác thực được kiểm tra khi hoàn tất. Màn admin chỉ hiện lịch sử của chính tài khoản gọi.
- Người vận hành xác minh danh tính theo [hướng dẫn khôi phục](KHOI_PHUC_TAI_KHOAN_QUAN_TRI.md). Dùng kênh đã xác minh trước sự cố khi chưa có email nhận cảnh báo hoặc hệ thống gửi thư chưa sẵn sàng.

## Thông báo bảo mật qua email

- `SecurityEmailController.java` chỉ nhận phiên chủ shop hoặc nhân viên với CSRF. `SecurityEmailVerification.java` yêu cầu MFA gần đây khi bắt đầu và kiểm tra mã xác minh email, ID tài khoản, phiên, phiên bản thông tin xác thực và hạn khi chốt. Chỉ email đăng nhập đã qua bước này mới đủ điều kiện nhận cảnh báo.
- `V43__add_staff_security_email.sql` ghi hai mốc cấp mã và hoàn tất cùng giao dịch với nhật ký V42. Nhánh xác thực bằng mã dự phòng ở `MfaService.java` cũng ghi một sự kiện cùng giao dịch. Hàng đợi lưu người nhận đã xác minh, loại và thời điểm sự kiện cùng dữ liệu giao vận.
- `SecurityEmailSender.java` gửi cảnh báo dạng văn bản về sự kiện, thời điểm và cách báo lại. Cảnh báo không chứa mã đặt lại, mã dự phòng, mã ứng dụng hay khóa QR. `SecurityMailDispatcher.java` khóa lượt gửi ngắn hạn và thử lại có giãn cách. SMTP có thể đã nhận thư khi ứng dụng bị ngắt giữa lúc gửi và đánh dấu, dẫn tới thư lặp ở người nhận.

## Thông báo đơn hàng và thống kê lượt xem

- `OrderService.checkout` ghi email đơn mới cùng giao dịch đặt và trừ kho. Với đích theo tài khoản, `OrderAlertRepository.enqueue` chọn địa chỉ đã xác minh trùng tài khoản hoạt động, có MFA và quyền cần thiết. Chế độ Gmail SMTP yêu cầu tài khoản xác thực trùng địa chỉ gửi, STARTTLS và kiểm tra chứng thư máy chủ. `SecurityEmailSender` kiểm lại hộp thư SMTP trước khi gửi. `OrderEmailDetails` chỉ đưa mã đơn, các dòng hàng và giá đã lưu lúc đặt vào mẫu, không đưa thông tin cá nhân khách hoặc thông tin ngân hàng.
- `OrderAlertRepository.enqueueCustomerReceipt` chỉ dùng địa chỉ email đơn lẻ do khách điền trên đơn web mới tạo, tối đa 5 thư mỗi địa chỉ trong 5 phút theo giới hạn từng tiến trình. Thiếu email hoặc chạm giới hạn vẫn đặt được đơn. Mẫu cho khách không gửi thông tin người nhận hoặc yêu cầu chuyển tiền. Trang tra cứu vẫn cần mã đơn và số điện thoại. `OrderEmailTemplate` lấy đích liên kết từ origin HTTPS cấu hình vận hành và thoát ký tự HTML.
- Cấu hình chân trang đi qua quyền chủ shop và CSRF của `PUT /api/v1/admin/shop`. `ShopSettingsService` kiểm tra các link công khai theo HTTPS hoặc đường dẫn nội bộ. Chân thư chỉ dùng thông tin liên hệ công khai, và chân trang giữ ẩn các đường dẫn chính sách chưa công bố.
- `GET /api/v1/admin/orders/alerts` kế thừa quyền Đơn hàng từ `SecurityConfig` và đặt `no-store`. `SecurityEmailController.sendTest` cần CSRF, MFA đã bật, địa chỉ đã xác minh và giới hạn theo tài khoản/mạng. Màn hình admin chỉ bật thông báo trình duyệt sau thao tác của người dùng.
- `ArticleController` và `ProductController` giới hạn yêu cầu ghi lượt xem theo mạng, bỏ lượt tài khoản cửa hàng và giữ CSRF. Số lượt là tín hiệu xếp hạng từ trình duyệt, độ chính xác còn phụ thuộc proxy và dữ liệu người dùng thật.

## Bổ sung sau đợt rà bảo mật tháng 12/2026

- V40 ràng buộc thử lại checkout với tài khoản hoặc mã nội bộ của phiên khách. Đơn khách cũ chưa có mã phiên vẫn tra cứu được. Kết quả tra cứu khách chỉ giữ món, trạng thái, số tiền và hướng dẫn thanh toán phù hợp. `OrderService`, `CheckoutController`.
- Chủ shop tải ảnh VietQR qua `POST /api/v1/admin/shop/transfer-image` với CSRF. Ảnh được giải mã, ghi lại PNG và so số tài khoản khi lưu. Đổi thông tin nhận tiền yêu cầu nhập lại mật khẩu và ghi loại sự kiện `PAYMENT_SETTINGS`. GET chỉ phục vụ ảnh đang dùng với `Cache-Control: no-store`. `TransferQrController`, `ShopSettingsService`.
- API và DB mặc định chỉ lắng nghe loopback. Tham số `HOMESTORE_COOKIE_SECURE=true` dùng khi triển khai HTTPS. Có ngưỡng đăng nhập, đăng ký, checkout, tra đơn và thay đổi thanh toán trong một tiến trình. Cần kiểm tra bảo vệ tại proxy và giám sát trên hạ tầng thật. [Rà soát mở bán](RA_SOAT_MO_BAN.md).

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
| 6d | GET | `/api/v1/articles`, `/api/v1/articles/*` | `permitAll`; bài ẩn hoặc hẹn ngày chưa tới thì 404 | — |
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
| 11c1 | GET, POST, PUT | `/api/v1/admin/orders/{id}/returns/**` | Chủ shop hoặc `ORDERS`. Mọi thao tác ghi cần CSRF. Phiếu được giới hạn theo ID đơn trong URL. | `SecurityConfig.java`, `AdminOrderReturnController.java`, `OrderReturnService.java` |
| 11c2 | GET, PUT | `/api/v1/admin/orders/reconciliation/**` | Chủ shop hoặc `ORDERS`. PUT cần CSRF và là luồng chuyển đơn COD sang đã thanh toán. Xuất Excel dùng cùng quyền đọc và trả `Cache-Control: no-store`. | `SecurityConfig.java`, `AdminPaymentReconciliationController.java`, `PaymentReconciliationService.java` |
| 11c3 | GET, POST | `/api/v1/admin/orders/manual/**` | Chủ shop hoặc `ORDERS`. POST cần CSRF. Mã thử lại của admin dùng bảng riêng với mã checkout của khách. | `SecurityConfig.java`, `AdminManualOrderController.java`, `ManualOrderRepository.java` |
| 11c4 | GET, PUT | `/api/v1/admin/orders/{id}/failed-delivery/**` | Chủ shop hoặc `ORDERS`. PUT cần CSRF. Kiểm hàng xác thực toàn bộ dòng thuộc đơn và khóa đơn khi chốt. | `SecurityConfig.java`, `AdminFailedDeliveryController.java`, `FailedDeliveryService.java` |
| 11d | ANY | `/api/v1/admin/customers/**` | Chủ shop hoặc `CUSTOMERS` | — |
| 11e | ANY | `/api/v1/admin/goods/**`, `products/**`, `attributes/**`, `brands/**`, `inventory/**` | Chủ shop hoặc `GOODS` | — |
| 11e1 | GET, POST | `/api/v1/admin/goods/receipts/**` | Chủ shop hoặc `GOODS`. POST dùng CSRF và mã phiếu cùng SKU để chặn cộng lặp | — |
| 11e2 | GET, POST, PUT | `/api/v1/admin/goods/warehouse/suppliers/**`, `/receipt-batches`, `/stock-counts/**` dưới kho | Chủ shop hoặc `GOODS`. POST và PUT cần CSRF, kể cả POST xem chênh lệch. | `SecurityConfig.java`, `PurchaseStockController.java` |
| 11f | ANY | `/api/v1/admin/categories/**` | Chủ shop hoặc `CATEGORIES` | — |
| 11g | ANY | `/api/v1/admin/articles/**` | Chủ shop hoặc `NEWS` | — |
| 11g1 | PUT | `/api/v1/admin/articles/{id}/visibility` | Chủ shop hoặc `NEWS`. Cần CSRF. | `AdminArticleController` |
| 11g2 | GET, PUT | `/api/v1/admin/shop/policies/**` | Chủ shop. PUT cần CSRF. GET công khai `/api/v1/shop/policies` chỉ trả nội dung công bố. | `ShopPolicyController`, `ShopPolicyRepository` |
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

### Ghi nhớ đăng nhập khách hàng và phản hồi

- `AuthController.login` nhận `remember` tùy chọn. `SecurityConfig.customerRememberMe` chỉ nhận lại tài khoản khách hàng còn hoạt động. Cookie có `HttpOnly` và `SameSite=Lax`, hạn 14 ngày. Nếu muốn duy trì cookie qua khởi động lại, đặt khóa riêng `HOMESTORE_AUTH_REMEMBER_KEY` trong môi trường. Nếu bỏ trống, mỗi tiến trình có khóa ngẫu nhiên riêng.
- `GET /products/{slug}/feedback` chỉ trả câu hỏi và đánh giá đã duyệt, không kèm danh tính tài khoản. `POST` ở địa chỉ đó và `GET/POST /support` cần vai trò `CUSTOMER`. `/admin/feedback/**` cần `ADMIN` hoặc phần `CUSTOMERS`. Mọi thao tác ghi cần CSRF.
- `GET /api/v1/merchant/products` chỉ trả dữ liệu công khai của biến thể đang bật. XML công khai yêu cầu tên miền HTTPS cấu hình, ảnh có URL HTTP(S) và dừng xuất khi shop ngưng nhận đơn.
- `GET /api/v1/search/trending` chỉ trả thẻ món đang công bố và cờ có dữ liệu xếp hạng. `POST /api/v1/products/{slug}/views?fromSearch=true` dùng CSRF như các lượt xem khác, chỉ ghi tổng theo món và ngày. Lượt xem của chủ shop và nhân viên không tính.
- `/home-preview` kiểm phiên ở máy chủ và yêu cầu chủ shop hoặc phần `BANNERS`. URL xem trước chỉ đổi thứ tự phần và nhóm hiển thị cho phiên đó. Lưu nháp ở trình duyệt không gọi API ghi. Xuất bản dùng lại `PUT /api/v1/admin/home` và CSRF.

### Quyền bàn làm việc người bán

- `SecurityConfig.java` đặt `/admin/goods/warehouse/**` và `/admin/goods/google` trước matcher đọc danh sách hàng dùng chung. Chỉ chủ shop hoặc phần `GOODS` truy cập các API này. Đổi giá theo lô dùng PUT và CSRF.
- `/admin/home/draft` dùng `SignedInUser.accountId()` để chọn nháp. `/admin/home/versions/**` và các thao tác ghi thuộc quyền `BANNERS` hoặc chủ shop.
- `/admin/feedback/**` vẫn thuộc phần `CUSTOMERS`. `FeedbackService` kiểm tra tài khoản sở hữu tin gốc khi gửi tiếp. API đọc chi tiết đơn vẫn dùng quyền `ORDERS`.
- `POST /api/v1/search/events` cần CSRF, bỏ lượt chủ shop và nhân viên và giới hạn theo phiên. `SearchMetrics` chỉ ghi số lượng theo ngày/cụm từ, lọc mẫu thông tin riêng tư phổ biến. `GET /admin/sales/search` thuộc quyền `SALES` hoặc chủ shop.

### Vận đơn và phiếu đóng gói

- `GET /admin/orders/packing`, `GET /admin/orders/{id}/shipment` và `PUT /admin/orders/shipments` yêu cầu chủ shop hoặc phần `ORDERS` trong `SecurityConfig.java`. PUT cần CSRF. Dữ liệu vận đơn và phiếu hiển thị trong admin.
- `OrderShipmentService.java` khóa các đơn khi ghi và kiểm tra phiên bản trường vận đơn để tránh đè thay đổi của thiết bị khác. Đọc phiếu dùng DTO riêng có tên, địa chỉ, số điện thoại và dòng hàng cần đóng gói.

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
| `POST /api/v1/auth/register` | Có | Có | Theo địa chỉ, trong tiến trình | Cần giới hạn thêm ở proxy |
| `POST /api/v1/auth/login` | Có | Có | Theo địa chỉ và email | `AuthController`, `LoginLimiter` |
| `POST /api/v1/cart/items` | **Có** | **Có** | **KHÔNG** | Thấp rủi ro |
| `POST /api/v1/checkout` | Có | Có | Theo địa chỉ, trong tiến trình | Thử lại ràng buộc phiên/tài khoản |
| `POST /api/v1/orders/lookup` | Có | Có | Theo địa chỉ và mã đơn | Trả bản rút gọn |
| `PUT /api/v1/auth/profile` | Không | Có | — | Quyền tài khoản hiện tại |

### 4.4 Đánh giá tổng thể

API ghi dùng CSRF. Ngưỡng trong tiến trình bổ sung giới hạn ở proxy và không đo được khả năng chịu tải trên hosting.

## 5. Nợ bảo mật đã biết

| ID | Mức | Vấn đề | Evidence | Trạng thái |
|---|---|---|---|---|
| ~~S1~~ | — | Xem đơn chỉ bằng mã đơn | `AI_CHANGELOG.md` 2026-12-23 | **ĐÃ SỬA** |
| ~~S2~~ | — | `/auth/profile`, `/auth/password` bị chặn oan | `AI_CHANGELOG.md` 2026-12-23 | **ĐÃ SỬA** |
| ~~S3~~ | — | Mật khẩu admin trong source | `AI_CHANGELOG.md` 2026-12-23 | **ĐÃ SỬA** |
| **S4** | Trung bình | Chống đăng ký tự động | `AuthController`, `PublicRequestLimits` | Có giới hạn trong tiến trình. Kiểm thêm proxy thật |
| **S5** | Trung bình | Chống đơn giả và tra đơn hàng loạt | `CheckoutController`, `OrderController`, `PublicRequestLimits` | Có ngưỡng trong tiến trình. Kiểm thêm proxy thật |
| **S6** | Trung bình | Bảo vệ cookie phiên và giỏ trên HTTPS | `application.yaml`, `CartController` | Cấu hình sẵn, cần kiểm trên hosting HTTPS |
| ~~S7~~ | — | Email cá nhân tự lên `ADMIN` | `AI_CHANGELOG.md` 2026-12-23 | **ĐÃ SỬA** |
| **S8** | **TRUNG BÌNH** | `/admin` không có server-side auth guard; render UI admin cho mọi khách | `app/admin/layout.tsx:13-19` (chỉ `<AdminShell>`); `admin-shell.tsx:28-33` chỉ check client-side | **CONFIRMED** |
| **S9** | **THẤP** | `/dev/design-system` public, không guard (chỉ `robots: noindex`) | `app/dev/design-system/page.tsx:13` | **CONFIRMED** |
| **S10** | Thấp | Tiêu đề bảo mật trình duyệt | `next.config.ts` | Có chống iframe, nosniff, chính sách referrer và quyền trình duyệt. Cần xác minh CSP/HSTS ở hosting |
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
| **Quyền sở hữu và thử lại đơn** | **CÓ** | `OrderService.getOwnOrder`, `OrderIntegrationTests.shouldReturnSameOrderWhenCheckoutKeyIsRepeated`, kiểm tra hai tài khoản trên QA |
| **`PUT /auth/profile` trả 200 khi đã login** | **KHÔNG** | Không có test (S2) |
| Giới hạn đăng nhập sai | **CÓ** | `LoginLimiterTests` (3), `StaffIntegrationTests` |
| Quyền từng phần của nhân viên | **CÓ** | `StaffIntegrationTests` |
| Khóa tài khoản thì phiên đang mở hết hiệu lực | **CÓ** | `StaffIntegrationTests` |
| **Cart token của user khác không dùng được** | **GIÁN TIẾP** | `CartIntegrationTests` có scope test nhưng chưa đọc chi tiết |
| `X-Request-Id` chặn XSS trong log | **CÓ** | `FoundationTests.java:117` |

Ma trận quyền, quyền sở hữu và kết quả trả về cần được thử lại khi thay đổi endpoint.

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
