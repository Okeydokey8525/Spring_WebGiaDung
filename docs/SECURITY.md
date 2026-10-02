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
| `GET /api/v1/products`, `/api/v1/products/**` | **Ai cũng được** | Xem sản phẩm đang bán |
| **Mọi** `/api/v1/cart/**` | **Ai cũng được** | Giỏ hàng cho khách chưa đăng nhập |
| `POST /api/v1/checkout` | **Ai cũng được** | Đặt hàng không cần đăng nhập |
| `GET /api/v1/orders/my-orders` | **Cần đăng nhập** | Lịch sử mua hàng |
| `GET /api/v1/orders/**` | **Ai cũng được** | ⚠️ Xem mục 4 |
| **`/api/v1/admin/**`** | **Chỉ quản trị** | Toàn bộ chức năng quản trị |
| `GET /api/v1/auth/me` | **Cần đăng nhập** | Thông tin tài khoản hiện tại |
| **Mọi thứ khác** | **Bị chặn** | Mặc định — xem mục 2.3 |

### 2.2 Nguyên tắc "chặn mặc định"

Dòng cuối cùng của cấu hình là:

```
.anyRequest().denyAll()
```

Nghĩa là: **bất kỳ đường dẫn nào không được khai báo đều bị từ chối.**

Đây là cách an toàn — nếu ai đó thêm endpoint mới mà quên khai báo quyền, endpoint đó sẽ bị
chặn chứ không bị mở.

### 2.3 ⚠️ Hệ quả: 2 chức năng đang hỏng

Vì nguyên tắc trên, hai chức năng sau **không** có trong danh sách cho phép, nên bị chặn
với **mọi** tài khoản, kể cả quản trị viên:

| Chức năng | Đường dẫn | Trạng thái |
|---|---|---|
| Sửa họ tên | `PUT /api/v1/auth/profile` | ❌ **403** |
| Đổi mật khẩu | `PUT /api/v1/auth/password` | ❌ **403** |

Trang "Thông tin tài khoản" gọi cả hai. Vì không có kiểm thử nào bao phủ nên lỗi này
không bị phát hiện.

**Sửa:** thêm `authenticated()` cho hai đường dẫn này trong cấu hình.

### 2.4 Thứ tự khớp rất quan trọng

Spring Security dùng **quy tắc khớp đầu tiên**. Nếu thêm sai thứ tự, một đường dẫn có thể
rơi vào quy tắc sai.

Ví dụ: `GET /api/v1/orders/my-orders` phải **đứng trước** `GET /api/v1/orders/**`.
Nếu đảo lại, mọi người đều đọc được lịch sử mua hàng của nhau.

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

### 4.2 Khó có thể đoán được

Mã đơn hàng có dạng:

```text
HS-20261002-A1B2C3
     │        └── 6 ký tự từ hệ 16 (0-9, A-F)
     └── ngày đặt hàng — ai cũng đoán được
```

6 ký tự hệ 16 ⇒ **16.777.216** khả năng **cho mỗi ngày**.

Kết hợp với việc **không giới hạn số lần gọi**, viết một đoạn script thử tuần tự là tìm được
đơn hàng của người khác và đọc thông tin cá nhân của họ.

**Mức độ:** cao.

**Cách sửa (chưa thực hiện):** yêu cầu đăng nhập, hoặc so khớp mã đơn với tài khoản đang
đăng nhập, hoặc yêu cầu thêm thông tin xác minh.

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

## 5. ⚠️ Không giới hạn số lần gọi

Hệ thống **không có** cơ chế giới hạn tần suất gọi (rate limit).

| Đường dẫn | Ai cũng gọi được | Rủi ro |
|---|---|---|
| `POST /api/v1/auth/login` | ✅ | **Thử mật khẩu liên tục** (brute force) |
| `POST /api/v1/auth/register` | ✅ | Tạo hàng loạt tài khoản rác |
| `POST /api/v1/checkout` | ✅ | Tạo hàng loạt đơn hàng giả, làm cạn kho |
| `GET /api/v1/orders/{mã}` | ✅ | Dò mã đơn (mục 4.2) |
| `GET /api/v1/products` | ✅ | Gây tải máy chủ |

**Chưa có** tính năng khóa tài khoản sau N lần thất bại. Bảng tài khoản không có cột
đếm số lần đăng nhập sai.

**Đề xuất (chưa thực hiện):** thêm giới hạn theo địa chỉ IP cho đăng nhập và tra cứu đơn hàng.

## 6. ⚠️ Mật khẩu quản trị nằm trong mã nguồn

### 6.1 Vấn đề

Một đoạn mã chạy mỗi lần ứng dụng khởi động:

```java
// AdminAccountInitializer.java:17-19
public static final String DEFAULT_ADMIN_EMAIL = "admin@homestore.vn";
public static final String DEFAULT_USER_EMAIL = "leducluong.08052005@gmail.com";
public static final String DEFAULT_ADMIN_PASSWORD = "Admin@123456";
```

Nó làm **ba** việc:

1. Tạo tài khoản quản trị nếu chưa có
2. **Ghi đè** quyền và **mật khẩu** của tài khoản quản trị đó **mỗi lần khởi động**
3. **Tự động nâng quyền** một địa chỉ email cá nhân lên `ADMIN` mỗi lần khởi động

### 6.2 Hai hệ quả nghiêm trọng

**a) Ai đọc mã nguồn cũng biết mật khẩu quản trị.**
Mật khẩu này còn được ghi trong tài liệu vận hành của dự án — tức là đã công khai.

**b) Không thể đổi mật khẩu quản trị.**
Quản trị đổi mật khẩu thành mật khẩu mạnh ⇒ lần khởi động tiếp theo, mật khẩu bị ghi đè
về giá trị yếu trong mã nguồn.

### 6.3 Không có điều kiện môi trường

Đoạn mã này chạy ở **mọi** môi trường — không có cờ bật/tắt theo profile.

**Khuyến nghị (chưa thực hiện):**

1. Xoá mật khẩu và email khỏi mã nguồn
2. Đọc từ biến môi trường
3. Chỉ tạo tài khoản lần đầu, **không** ghi đè nếu đã tồn tại
4. Tắt hẳn ở môi trường thật
5. Xoá địa chỉ email cá nhân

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
□ Thử đăng nhập sai 10 lần liên tiếp → hệ thống phải có phản ứng
□ Đường dẫn lạ trong /api/v1/admin/ → phải bị từ chối
```

## 10. Checklist thêm endpoint mới

Làm theo đúng thứ tự:

```text
□ 1. KHAI BÁO QUYỀN trong SecurityConfig
□      Chọn: permitAll / authenticated / hasRole("ADMIN")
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
| 4 | Không giới hạn tần suất đăng nhập / đặt hàng / tra cứu đơn |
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
