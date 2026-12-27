# SECURITY

> Mô hình bảo mật cho người đọc + checklist. Phân tích kỹ thuật kèm `file:line`:
> [`AI_SECURITY.md`](AI_SECURITY.md).

## 1. Mô hình tổng thể

Hệ thống dùng **phiên làm việc lưu trên máy chủ** (session cookie) kèm **mã chống giả mạo
phiên** (CSRF). **Không** dùng token JWT, **không** dùng OAuth, **không** dùng API key.

```mermaid
flowchart TD
    U([Người dùng])
    N["Next.js<br/>:3000"]
    S["Spring Security<br/>:18080"]
    DB[("SQL Server")]

    U -->|"1. GET /api/v1/auth/csrf<br/>nhận mã chống giả mạo"| N
    N --> S
    S -->|"2. Trả mã + tạo phiên"| N
    N -->|"3. Đăng nhậh kèm mã CSRF<br/>Đặt cookie phiên"| U
    U -->|"4. Mọi request sau:<br/>cookie phiên + mã CSRF"| N
    N --> S
    S -->|"5. Kiểm tra phiên + CSRF<br/>+ phân quyền"| DB

    style S fill:#f0e8d7,stroke:#995c0d
```

### 1.1 Ba lớp bảo vệ

| Lớp | Chống gì | Cách hoạt động |
|---|---|---|
| **Phiên làm việc** | Giả mạo danh tính | Cookie ngẫu nhiên lưu trên máy chủ, trình duyệt chỉ giữ mã |
| **Mã CSRF** | Trang khác gửi request thay bạn | Mỗi phiên có mã bí mật; request thay đổi dữ liệu phải kèm mã đó |
| **Phân quyền theo đường dẫn** | Truy cập chức năng không thuộc về bạn | Mỗi nhóm đường dẫn gắn một quyền cụ thể |

### 1.2 Đổi mã phiên khi đăng nhập

Khi đăng nhập thành công, hệ thống **đổi mã định danh phiên** (`JSESSIONID`).

**Vì sao?** Chống "chiếm quyền phiên". Nếu không đổi, kẻ tấn công có thể gán cookie phiên
trước đó vào trình duyệt nạn nhân; sau khi nạn nhân đăng nhập, kẻ tấn công dùng được phiên đó.

### 1.3 Mật khẩu lưu thế nào

Mật khẩu **không** được lưu dạng rõ. Hệ thống băm nó bằng thuật toán chậm (bcrypt) kèm
một mã thuật toán để có thể nâng cấp sau này.

Nghĩa là: kể cả quản trị viên có quyền truy cập cơ sở dữ liệu cũng **không đọc được**
mật khẩu của ai.

### 1.4 Vì sao không cần cấu hình CORS

Trình duyệt chỉ giao tiếp với Next.js (một địa chỉ duy nhất). Next.js làm trung gian chuyển
tiếp tới máy chủ. Vì vậy trình duyệt **không bao giờ** coi đây là gọi chéo miền.

Kiểm chứng: tìm kiếm `Cors` trong toàn bộ mã Java — **không có kết quả nào**.

**Khi nào cần CORS?** Khi chạy frontend và backend ở **hai tên miền khác nhau**.
Khi đó phải cấu hình thêm ở máy chủ, và cookie phiên phải đổi thành
`SameSite=None; Secure`. Hiện hệ thống chưa hỗ trợ.

## 2. Phân quyền theo vai trò

### 2.1 Ma trận đầy đủ

Nguồn duy nhất: `identity/security/SecurityConfig.java:110-127`

| Đường dẫn | Ai được vào | Ghi chú |
|---|---|---|
| `/actuator/health` | **Ai cũng được** | Kiểm tra máy chủ có sống không |
| `GET /api/v1/auth/csrf` | **Ai cũng được** | Cần lấy mã CSRF trước khi đăng nhập |
| `POST /api/v1/auth/register` | **Ai cũng được** | Đăng ký tài khoản |
| `POST /api/v1/auth/login` | **Ai cũng được** | Đăng nhập |
| `GET /api/v1/categories/**` | **Ai cũng được** | Xem cây danh mục |
| `GET /api/v1/brands/**` | **Ai cũng được** | Xem danh sách thương hiệu |
| `GET /api/v1/banners` | **Ai cũng được** | Banner đang hiện trên trang chủ |
| `GET /api/v1/home` | **Ai cũng được** | Thứ tự các phần ở trang chủ, món bán chạy |
| `POST /api/v1/products/*/views` | **Ai cũng được** (cần CSRF) | Cộng một lượt xem cho món, không lưu người xem |
| `GET /api/v1/articles`, `/api/v1/articles/*` | **Ai cũng được** | Tin tức đã tới ngày đăng |
| `GET /api/v1/promotions` | **Ai cũng được** | Tên và ngày cuối của đợt giảm giá đang chạy |
| `GET /api/v1/shop` | **Ai cũng được** | Số điện thoại, địa chỉ shop; không có tài khoản ngân hàng |
| `GET /api/v1/products`, `/api/v1/products/**` | **Ai cũng được** | Xem sản phẩm đang bán |
| **Mọi** `/api/v1/cart/**` | **Ai cũng được** | Giỏ hàng cho khách chưa đăng nhập |
| `POST /api/v1/checkout` | **Ai cũng được** | Đặt hàng không cần đăng nhập |
| `POST /api/v1/orders/lookup` | **Ai cũng được** | Tra cứu đơn, phải đúng cả mã đơn và số điện thoại |
| `GET /api/v1/orders/**` | **Cần đăng nhập** | Chỉ xem được đơn của chính mình |
| **`/api/v1/admin/**`** | **Chủ shop**, và nhân viên trong phần được giao | Xem mục 2.1b |
| `GET /api/v1/auth/me`, `PUT /api/v1/auth/profile`, `PUT /api/v1/auth/password` | **Cần đăng nhập** | Tài khoản của mình |
| **Mọi thứ khác** | **Bị chặn** | Mặc định — xem mục 2.3 |

### 2.1b Chủ shop và nhân viên

Trên màn hình chỉ có hai chức vụ: **Quản trị viên** (chủ shop trong tài liệu này) và **Bán hàng** (nhân viên). Quản trị viên làm được mọi việc. Người bán hàng chỉ mở được phần được tích ở trang **Tài khoản**, lúc thêm mới thì tích sẵn đủ 8 phần:

| Phần | Làm được |
|---|---|
| Đơn hàng | Gọi khách, chốt phí ship, gửi hàng, hủy đơn |
| Khách hàng | Xem ai đã mua, khóa tài khoản khách |
| Hàng hóa | Đăng món, sửa giá, số lượng, thêm hãng |
| Danh mục | Thêm nhóm hàng, ảnh và thông số |
| Tin tức | Viết và sửa bài |
| Banner, trang chủ | Đổi banner, xếp thứ tự trang chủ |
| Giảm giá | Mở và sửa đợt giảm giá |
| Số liệu | Xem tiền bán được |

Thông tin shop, Tài khoản và Nhật ký luôn chỉ chủ shop mở được. Ẩn mục trong menu chỉ để dễ dùng; người chặn thật là máy chủ.

- Tài khoản mới nhận mật khẩu tạm, chỉ hiện một lần. Lần đầu đăng nhập phải đặt mật khẩu riêng rồi mới làm được việc.
- Khóa hay bớt quyền có tác dụng ngay, kể cả khi người đó đang mở trang.
- Không ai tự khóa được mình, và shop luôn còn ít nhất một chủ shop.

### 2.2 Nguyên tắc "chặn mặc định"

Dòng cuối cùng của cấu hình là:

```
.anyRequest().denyAll()
```

Nghĩa là: **bất kỳ đường dẫn nào không được khai báo đều bị từ chối.**

Đây là cách an toàn — nếu ai đó thêm endpoint mới mà quên khai báo quyền, endpoint đó sẽ bị
chặn chứ không bị mở.

### 2.3 Hệ quả

Thêm endpoint mà quên khai báo quyền thì nó trả 403. Sửa họ tên và đổi mật khẩu từng hỏng vì lý do này, đã sửa 2026-12-23.

### 2.4 Thứ tự khớp rất quan trọng

Spring Security dùng **quy tắc khớp đầu tiên**. Nếu thêm sai thứ tự, một đường dẫn có thể
rơi vào quy tắc sai.

Ví dụ: `GET /api/v1/orders/my-orders` phải **đứng trước** `GET /api/v1/orders/**`.
Hiện cả hai đều cần đăng nhập, nhưng vẫn nên giữ quy tắc hẹp đứng trước quy tắc rộng.

## 3. Mã chống giả mạo phiên (CSRF)

### 3.1 Vấn đề CSRF là gì

Giả sử khách đang đăng nhập HomeStore. Khách mở một tab khác và truy cập trang lạ.

Nếu trang lạ đó chứa:

```html
<form action="https://homestore.vn/api/v1/admin/products" method="POST">
```

thì trình duyệt sẽ **tự động** gửi yêu cầu kèm cookie phiên của khách tới máy chủ HomeStore.
Máy chủ thấy cookie hợp lệ ⇒ tưởng là chính khách yêu cầu.

Cơ chế CSRF chặn việc này: yêu cầu kèm cookie **phải** có thêm một mã bí mật mà chỉ
JavaScript trên đúng trang HomeStore mới đọc được. Trang lạ không đọc được mã đó.

### 3.2 Cách hoạt động ở đây

```text
1. Frontend gọi:   GET /api/v1/auth/csrf
2. Máy chủ trả:    { "token": "...", "headerName": "X-CSRF-TOKEN", "parameterName": "_csrf" }
3. Frontend lưu:   token trong bộ nhớ
4. Frontend gửi:   POST /api/v1/checkout
                   Headers: Cookie: JSESSIONID=...
                            X-CSRF-TOKEN: <token>
5. Máy chủ đối chiếu: token trong header có khớp token của phiên?
```

### 3.3 Phạm vi bảo vệ

**Không có** đường dẫn nào được miễn mã CSRF.

Mọi thao tác thay đổi dữ liệu (`POST`, `PUT`, `DELETE`) đều cần mã.

Kiểm chứng: không có cấu hình miễn trừ nào trong `SecurityConfig.java:103`.

### 3.4 Đánh giá

| Điểm | Đánh giá |
|---|---|
| Bảo vệ CSRF có đầy đủ không? | ✅ **Có** |
| Có chỗ nào hở không? | ✅ **Không** — mọi thao tác thay đổi đều được bảo vệ |
| Điểm yếu thực sự ở đâu? | ⚠️ **Không giới hạn số lần gọi.** Xem mục 5 |

## 4. Rủi ro rò rỉ dữ liệu

### 4.1 ⚠️ Tra cứu đơn hàng không kiểm tra chủ sở hữu

`GET /api/v1/orders/{mã-đơn-hàng}` — **bất kỳ ai** cũng gọi được, không cần đăng nhập.

**Vấn đề:** phản hồi chứa toàn bộ thông tin cá nhân của người đặt:

| Trường | Ví dụ |
|---|---|
| Họ tên | Nguyễn Văn A |
| Email | a@example.com |
| **Số điện thoại** | 09xx xxx xxx |
| **Địa chỉ nhận hàng** | Số nhà, phường, quận, tỉnh |
| Ghi chú đơn hàng | Có thể chứa thông tin nhạy cảm |

**Không có** bước kiểm tra đơn hàng này có thuộc về người đang hỏi hay không.

### 4.2 Mã đơn không phải là mật khẩu

Mã đơn có dạng `HS-20261002-A1B2C3`: ngày ai cũng biết, 6 ký tự còn lại chỉ có khoảng 16,8 triệu khả năng mỗi ngày.
Vì vậy từ 2026-12-23, muốn xem đơn phải đăng nhập đúng tài khoản đặt, hoặc nhập **cả mã đơn và số điện thoại**.
Nhập sai cái nào cũng nhận cùng một câu trả lời. Còn thiếu: giới hạn số lần thử.

### 4.3 Giỏ hàng — đã kiểm tra đúng

Khác với đơn hàng, các thao tác giỏ hàng **có** kiểm tra chủ sở hữu:

| Thao tác | Cách kiểm tra |
|---|---|
| Sửa số lượng | Tìm món theo **cả** mã món **và** mã giỏ của bạn |
| Xoá món | Xoá theo **cả** mã món **và** mã giỏ của bạn |

⇒ Không thể sửa/xoá món trong giỏ của người khác bằng cách đoán mã món.

### 4.4 Rủi ro khi chiếm giỏ hàng — cần mã bí mật

Giỏ của khách chưa đăng nhập được nhận diện bằng một mã ngẫu nhiên trong cookie trình duyệt.

**Nếu mã này bị lộ**, kẻ tấn công có thể xem giỏ hàng — và khi nạn nhân đăng nhập, giỏ đó
sẽ **được gắn vào tài khoản kẻ tấn công**.

Mã sinh bằng `UUID.randomUUID()` ⇒ 122 bit entropy, **không thực tế đoán trực tiếp**.

**Đường rò rỉ thực tế:** mã này cũng được gửi lại cho trình duyệt qua header phản hồi và
được JavaScript lưu trong `localStorage`. Nếu trang bị chèn mã độc, mã sẽ bị đánh cắp.

**Mức độ:** thấp (cần khai thác XSS trước).

### 4.5 Cookie chưa được gắn nhãn bảo mật

Cookie phiên và cookie mã giỏ được đặt:

```java
cartCookie.setHttpOnly(true);   // ✅ JavaScript không đọc được
cartCookie.setPath("/");
cartCookie.setMaxAge(30 * 24 * 60 * 60);
// ⚠️ THIẾU setSecure(true)
// ⚠️ THIẾU SameSite
```

| Nhãn | Cần có? | Hiện tại |
|---|---|---|
| `HttpOnly` | ✅ Chặn JavaScript đọc cookie | ✅ Có |
| `Secure` | ✅ Chỉ gửi qua HTTPS | ❌ **Thiếu** |
| `SameSite` | ✅ Chặn gửi cookie kèm yêu cầu chéo | ❌ **Thiếu** |

**Hệ quả:** nếu truy cập bằng HTTP thường, cookie phiên được gửi **không mã hoá**. Kẻ tấn công
trên cùng mạng có thể chặn và chiếm phiên.

**Đáng chú ý:** vì đã dùng Next.js rewrite nên request luôn cùng origin ⇒ mặc định của
trình duyệt là `SameSite=Lax`, tạm an toàn. Nhưng nếu cấu hình lại thành hai miền khác nhau
thì **phải** đặt `SameSite=None; Secure`.

## 5. ⚠️ Giới hạn số lần gọi

Đăng nhập đã có giới hạn: gõ sai 5 lần với một email thì phải đợi 15 phút (từ 2026-12-26). Các đường dẫn khác **chưa có**.

| Đường dẫn | Ai cũng gọi được | Rủi ro |
|---|---|---|
| `POST /api/v1/auth/register` | ✅ | Tạo hàng loạt tài khoản rác |
| `POST /api/v1/checkout` | ✅ | Tạo hàng loạt đơn hàng giả, làm cạn kho |
| `POST /api/v1/orders/lookup` | ✅ | Dò mã đơn kèm số điện thoại |
| `GET /api/v1/products` | ✅ | Gây tải máy chủ |

Số lần sai giữ trong bộ nhớ máy chủ, khởi động lại API thì đếm lại từ đầu.

**Đề xuất (chưa thực hiện):** thêm giới hạn cho tra cứu đơn, đặt hàng và đăng ký.

## 6. Tài khoản quản trị đầu tiên

Đặt `ADMIN_EMAIL` và `ADMIN_PASSWORD` (ít nhất 12 ký tự) trong `infrastructure/.env` rồi khởi động API. Tài khoản chỉ
được tạo **một lần**; sau đó đổi mật khẩu trên web thì khởi động lại vẫn giữ mật khẩu mới.

Trước 2026-12-23 mật khẩu nằm trong mã nguồn và còn trong lịch sử Git, nên không dùng lại mật khẩu đó ở đâu cả.

## 7. Kiểm tra dữ liệu đầu vào

### 7.1 Đã kiểm tra tốt

| Đầu vào | Cách kiểm tra |
|---|---|
| Mã định danh request (`X-Request-Id`) | Tối đa 128 ký tự, chỉ chữ/số/`-`/`_`/`.`/`:`. Sai ⇒ sinh mã mới. **Chống chèn mã độc vào log** |
| Email | Định dạng + tối đa 320 ký tự + tự chuyển chữ thường |
| Địa chỉ website của thương hiệu | Chỉ nhận `http`/`https`. **Chặn `javascript:` và `data:`** — chống chèn mã độc |
| Chuỗi rút gọn đường dẫn (slug) | Bỏ dấu tiếng Việt, chỉ giữ chữ thường/số/dấu gạch |
| Độ dài chuỗi | Giới hạn ở mức bảng + hợp đồng API |

### 7.2 Điểm yếu

**Mô tả sản phẩm không được làm sạch HTML.**

`description` là `NVARCHAR(MAX)`, không ràng buộc. Máy chủ chỉ cắt khoảng trắng thừa, **không**
loại bỏ thẻ HTML.

⇒ Trách nhiệm chống chèn mã độc thuộc về phía trình duyệt khi hiển thị.
**Cần kiểm tra** cách `product-detail` render trường này — nếu dùng
`dangerouslySetInnerHTML` thì cần bổ sung làm sạch.

**Địa chỉ ảnh không được kiểm tra.**

`product_media.url` nhận bất kỳ chuỗi nào từ trình duyệt, không kiểm tra giao thức.
Nếu được hiển thị trong thẻ `<img>` thì không nguy hiểm, nhưng nếu dùng ở chỗ khác thì cần
giới hạn danh sách giao thức cho phép.

**Chưa có chức năng tải tệp lên.**

Nên chưa có rủi ro từ tệp tải lên. Khi thêm tính năng này, cần kiểm tra chữ ký đặc trưng của
tệp (magic bytes) chứ không tin tên tệp do trình duyệt gửi lên, lưu ngoài thư mục web,
và phục vụ qua tên miền riêng.

## 8. Header bảo mật

| Header | Chống gì | Trạng thái |
|---|---|---|
| `X-Request-Id` | Truy vết log | ✅ Có |
| `X-Content-Type-Options` | Chặn trình duyệt đoán kiểu tệp | ❌ Thiếu |
| `X-Frame-Options` | Chống nhúng trang vào trang khác | ❌ Thiếu |
| `Content-Security-Policy` | Hạn chế nguồn script | ❌ Thiếu |
| `Strict-Transport-Security` | Ép dùng HTTPS | ❌ Thiếu |

**Không có** cấu hình nào trong hệ thống đặt các header này — không ở máy chủ Java,
không ở Next.js.

### 8.1 ⚠️ Nếu sau này thêm Content-Security-Policy

Chỉ định `script-src 'unsafe-inline'` sẽ **vô hiệu hoá** tác dụng chống XSS của chính nó.
Nếu buộc phải dùng `'unsafe-inline'`, thì nói thẳng là CSP **không** bảo vệ được — đừng tạo
cảm giác an toàn giả.

## 9. Kiểm thử bảo mật hiện có

### 9.1 Đã được kiểm tra

| Hành vi | Trạng thái |
|---|---|
| Lấy được mã CSRF trước khi đăng nhập | ✅ Có kiểm thử |
| Khách chưa đăng nhập bị chặn khỏi API quản trị | ✅ Có kiểm thử |
| Khách hàng bị chặn khỏi API quản trị | ✅ Có kiểm thử |
| Đăng nhập sai trả về lỗi 401 | ✅ Có kiểm thử |
| Phiên được lưu sau khi đăng nhập | ✅ Có kiểm thử |
| `X-Request-Id` chặn ký tự nguy hiểm | ✅ Có kiểm thử |

### 9.2 ⚠️ Chưa được kiểm tra

| Hành vi | Trạng thái |
|---|---|
| **Không đọc được đơn hàng của người khác** | ❌ Không có kiểm thử — **và mã hiện đang cho phép** |
| **`PUT /auth/profile` trả 200 khi đã đăng nhập** | ❌ Không có kiểm thử — **và mã hiện đang chặn** |
| Giới hạn số lần đăng nhập | ❌ Tính năng chưa tồn tại |
| Không dùng được mã giỏ của người khác | ⚠️ Có gián tiếp nhưng chưa kiểm tra kỹ |

**Kết luận quan trọng:** kiểm thử bảo mật tập trung vào **bảng phân quyền** — kiểm tra
"ai được vào đâu". **Không có** kiểm thử nào cho **kiểm soát chủ sở hữu dữ liệu**
(đơn hàng của ai, giỏ hàng của ai).

Đây chính là lý do hai vấn đề ở mục 4.1 và 2.3 tồn tại mà không ai phát hiện.

### 9.3 Bổ sung kiểm thử nên làm

```text
□ Người dùng A đặt hàng → lấy mã đơn
□ Người dùng B đăng nhập → gọi GET /orders/{mã đơn của A} → phải bị từ chối
□ Người dùng A đăng nhập → sửa hồ sơ → phải thành công (200)
□ Gửi yêu cầu thay đổi dữ liệu mà không kèm mã CSRF → phải bị từ chối (403)
☑ Thử đăng nhập sai nhiều lần → phải đợi 15 phút (đã có test)
□ Đường dẫn lạ trong /api/v1/admin/ → phải bị từ chối
```

## 10. Checklist thêm endpoint mới

Làm theo đúng thứ tự:

```text
□ 1. KHAI BÁO QUYỀN trong SecurityConfig
□      Chọn: permitAll / authenticated / ownerOr(phần được giao) / hasRole("ADMIN")
□      Đặt ĐÚNG THỨ TỰ — quy tắc khớp đầu tiên thắng
□      Mặc định chặn tất cả ⇒ quên khai báo = 403
□
□ 2. NẾU CẦN ĐĂNG NHẬP: kiểm tra chủ sở hữu dữ liệu ở tầng service
□      Không chỉ dựa vào việc "đường dẫn nằm trong /admin"
□      Lấy ID người dùng từ phiên đăng nhập, không nhận từ body
□
□ 3. NẾU LÀ THAO TÁC THAY ĐỔI DỮ LIỆU (POST/PUT/DELETE)
□      Kiểm thử phải dùng .with(csrf())
□
□ 4. NẾU AI CŨNG GỌI ĐƯỢC: cân nhắc giới hạn tần suất
□
□ 5. PHẢN HỒI
□      Trả đối tượng DTO, KHÔNG trả thực thể cơ sở dữ liệu
□      Lỗi trả đúng định dạng problem+json
□      Mã lỗi đúng ngữ nghĩa: 400 / 401 / 403 / 404 / 409
□
□ 6. KIỂM THỬ: đủ cả nhánh 401 / 403 / 404 / 409
□
□ 7. ĐẦU VÀO: validate bằng annotation, có ràng buộc ở cơ sở dữ liệu
□
□ 8. CẬP NHẬT bảng phân quyền trong tài liệu này
```

### 10.1 Ba lỗi thường gặp nhất

| # | Lỗi | Hậu quả |
|---|---|---|
| 1 | Thêm endpoint mà không khai báo quyền | 403 — chức năng không dùng được |
| 2 | Đặt `/api/v1/orders/**` **trước** `/api/v1/orders/my-orders` | Lộ lịch sử mua hàng của khách |
| 3 | Nhận `userId` từ body thay vì lấy từ phiên | Người dùng A xem được dữ liệu của người dùng B |

## 11. Checklist trước khi lên production

```text
□ Xoá mật khẩu quản trị khỏi mã nguồn
□ Tắt đoạn mã tạo tài khoản mặc định ở môi trường thật
□ Xoá địa chỉ email cá nhân khỏi mã nguồn
□ Bật kiểm tra chứng thư máy chủ (trustServerCertificate=false)
□ Đặt cookie: Secure + SameSite
□ Thêm header bảo mật
□ Thêm giới hạn tần suất cho đăng nhập và tra cứu đơn hàng
□ Sửa tra cứu đơn hàng: kiểm tra chủ sở hữu
□ Sửa 2 endpoint bị chặn oan
□ Đổi mật khẩu tài khoản quản trị hiện có
□ Cấu hình sao lưu cơ sở dữ liệu
□ Thiết lập CI chạy kiểm thử + lint
□ Kiểm tra không còn secret trong mã nguồn
```

## 12. Danh sách nợ bảo mật

Xem bảng chi tiết 13 mục kèm bằng chứng ở [`AI_SECURITY.md`](AI_SECURITY.md) mục 5.
Tóm tắt theo mức độ:

### Cao

| # | Vấn đề |
|---|---|
| 1 | Tra cứu đơn hàng không kiểm tra chủ sở hữu — rò rỉ thông tin cá nhân |
| 2 | Hai chức năng (sửa hồ sơ, đổi mật khẩu) bị chặn do cấu hình |
| 3 | Mật khẩu quản trị nằm trong mã nguồn, bị ghi đè mỗi lần khởi động |

### Trung bình

| # | Vấn đề |
|---|---|
| 4 | Không giới hạn tần suất đăng ký / đặt hàng / tra cứu đơn (đăng nhập đã có) |
| 5 | Cookie phiên thiếu nhãn `Secure` và `SameSite` |
| 6 | Địa chỉ email cá nhân tự động được nâng quyền quản trị |
| 7 | Trang quản trị không có kiểm tra đăng nhập phía máy chủ |

### Thấp

| # | Vấn đề |
|---|---|
| 8 | Trang xem thiết kế công khai |
| 9 | Thiếu header bảo mật |
| 10 | Tồn kho không có cơ chế chống ghi đè khi xử lý đồng thời |

### Đã làm đúng

| # | Điểm tốt |
|---|---|
| 11 | Giá nhập không bao giờ lộ ra phía khách |
| 12 | Chặn giao thức nguy hiểm trong địa chỉ website thương hiệu |
| 13 | Thông báo đăng nhập sai luôn giống nhau — chống dò tài khoản |
