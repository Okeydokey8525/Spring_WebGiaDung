# DOMAIN

> Nghiệp vụ theo góc nhìn người hiểu nghiệp vụ. Quy tắc chính xác kèm `file:line`:
> [`AI_DOMAIN_RULES.md`](AI_DOMAIN_RULES.md).

## 1. HomeStore bán gì

Đồ gia dụng, đồ dùng hằng ngày và tiện ích thực tế. **Một cửa hàng duy nhất** — không có
người bán thứ ba.

Điều này quyết định rất nhiều thứ ở phía dưới: không có hoa hồng, không cần quản lý nhiều
người bán, không có đánh giá sản phẩm (vì chính cửa hàng bán).

Danh mục hiển thị trên trang chủ chia thành 10 nhóm: Nhà bếp · Gia dụng · Điện gia dụng ·
Lưu trữ & sắp xếp · Vệ sinh nhà cửa · Phòng tắm · Chăm sóc cá nhân · Học tập & văn phòng ·
Du lịch & tiện ích · Đồ dùng khác.

> 10 nhóm này hiện chỉ tồn tại trong mã frontend, **không** lấy từ database.
> Xem [`AI_CURRENT_STATE.md`](AI_CURRENT_STATE.md) câu hỏi Q4.

## 2. Ai thao tác

| Vai trò | Được làm gì |
|---|---|
| **Khách chưa đăng nhập** | Xem sản phẩm, thêm vào giỏ (giỏ tạm), đặt hàng, tra cứu đơn bằng mã |
| **Khách đã đăng nhập** | Như trên + xem lịch sử mua hàng, sửa họ tên, đổi mật khẩu |
| **Quản trị viên** | Quản lý danh mục, thương hiệu, thuộc tính, sản phẩm, biến thể, ảnh, tồn kho, đơn hàng, khách hàng |

Chỉ có **2 vai trò**: Khách hàng và Quản trị viên. Không có vai trò "nhân viên".
Không có khách hàng B2B.

## 3. Sản phẩm và biến thể

### 3.1 Vì sao tách sản phẩm và biến thể

Một sản phẩm có thể có nhiều phiên bản: khác màu, khác kích thước, khác dung tích. Người mua
chọn phiên bản, nhưng trang danh sách chỉ cần biết sản phẩm đó có bao nhiêu phiên bản và
khoảng giá từ đâu đến đâu.

```text
Sản phẩm "Bình giữ nhiệt Inox 500ml"
├── Biến thể: Xanh lá  (mã SP-001-GN)  — 180.000đ
├── Biến thể: Đen      (mã SP-001-DK)  — 180.000đ
└── Biến thể: Bộ 2 hộp (mã SP-001-2)  — 340.000đ
```

### 3.2 Những gì thuộc sản phẩm, những gì thuộc biến thể

| Thuộc tính | Sản phẩm | Biến thể | Vì sao |
|---|---|---|---|
| Tên | ✅ | — | Tên chung cho cả nhóm phiên bản |
| Mô tả chi tiết | ✅ | — | Mô tả chung |
| Danh mục | ✅ | — | Một sản phẩm thuộc một danh mục |
| Thương hiệu | ✅ | — | Có thể không có thương hiệu |
| Ảnh | ✅ | ✅ | Ảnh chung + ảnh riêng cho từng phiên bản |
| **Mã sản phẩm (SKU)** | — | ✅ | Mỗi phiên bản một mã riêng |
| **Giá bán** | — | ✅ | Mỗi phiên bản một giá |
| **Giá niêm yết** | — | ✅ | Giá gạch ngang khi giảm |
| **Giá nhập** | — | ✅ | Chỉ quản trị viên thấy, khách **không** thấy |
| **Tồn kho** | — | ✅ | Mỗi phiên bản một mức tồn |
| Thuộc tính (màu, dung tích) | ✅ định nghĩa | ✅ gán giá trị | Xem mục 3.4 |

> **Điểm cần nhớ:** giá nhập (`costPrice`) **không bao giờ** xuất hiện trong phản hồi API cho
> trang khách. Chỉ trang quản trị thấy.

### 3.3 Điều kiện để khách mua được

Cả ba điều kiện phải thỏa mãn cùng lúc:

| Điều kiện | Nếu không |
|---|---|
| Sản phẩm đang **Hiển thị** (`ACTIVE`) | Báo "Sản phẩm không khả dụng" |
| Biến thể đang **Bán được** (`ACTIVE`) | Báo "Phiên bản không khả dụng" |
| Còn tồn kho (trừ khi cho phép đặt trước) | Báo "Chỉ còn tối đa N sản phẩm" |

⇒ Sản phẩm ở trạng thái "Tạm ẩn" thì kể cả biến thể đang bán cũng **không** mua được.
Đây là hành vi có chủ ý: quản trị viên chỉ cần ẩn sản phẩm là ẩn luôn khỏi bán.

### 3.4 Ba tầng thuộc tính

Thuộc tính sản phẩm là khái niệm dễ gây nhầm nhất. Có **ba** bảng liên quan:

```mermaid
flowchart TD
    A["Thuộc tính<br/>'Màu sắc'"]
    AV["Giá trị<br/>'Đen' · 'Trắng'"]
    PA["Gán cho sản phẩm<br/>(sản phẩm này có thuộc tính Màu sắc)"]
    PAV["Gán giá trị<br/>(chọn được các giá trị)"]
    V["Biến thể<br/>(gán 1 giá trị cho mỗi thuộc tính)"]

    A --> AV
    A --> PA
    AV --> PAV
    PA --> PAV
    PA -.->|"biến thể chỉ được gán giá trị<br/>của thuộc tính đã gán cho sản phẩm"| V
    AV -.-> V

    style A fill:#e6f0e9
    style PA fill:#f0e8d7
    style V fill:#eef
```

**Quy tắc quan trọng:** một biến thể chỉ được dùng **những giá trị của những thuộc tính đã
được gán cho sản phẩm cha**. Không thể tạo biến thể màu "Đen" cho một sản phẩm chưa khai báo
thuộc tính "Màu sắc".

Mỗi biến thể chọn **tối đa 1 giá trị** cho mỗi thuộc tính. (Database chặn bằng ràng buộc dữ liệu.)

### 3.5 Vòng đời sản phẩm

```mermaid
stateDiagram-v2
    [*] --> Nháp: Quản trị tạo mới
    Nháp --> Đang_bán: duyệt đăng
    Đang_bán --> Tạm_ẩn: ngừng bán tạm
    Tạm_ẩn --> Đang_bán: bán lại
    Nháp --> Tạm_ẩn: ẩn luôn
    Nháp --> Lưu_trữ: xoá
    Đang_bân --> Lưu_trữ: xoá
    Tạm_ẩn --> Lưu_trữ: xoá
    Lưu_trữ --> [*]: không thể hoàn tác
```

| Trạng thái | Trên trang khách | Quản trị sửa được? |
|---|---|---|
| **Nháp** | Ẩn | ✅ |
| **Đang bán** | **Hiện** | ✅ |
| **Tạm ẩn** | Ẩn | ✅ |
| **Lưu trữ** | Ẩn | ❌ |

### 3.6 Vì sao "xoá" lại là "lưu trữ"

Khi quản trị bấm **Xoá**, sản phẩm **không bị xoá khỏi cơ sở dữ liệu**. Nó chuyển sang
trạng thái "Lưu trữ" và đóng dấu thời điểm.

**Vì sao?** Vì đơn hàng cũ vẫn cần hiển thị "Bình giữ nhiệt Inox 500ml". Nếu xoá hẳn,
lịch sử mua hàng của khách sẽ thành vô nghĩa.

**Đánh đổi:** không có chức năng "khôi phục". Xoá là vĩnh viễn trên phía người dùng.

Bấm Xoá lần thứ hai không làm gì thêm và **không** đổi thời điểm lưu trữ ban đầu.

Cùng cơ chế này áp dụng cho biến thể. Nhưng danh mục, thương hiệu, thuộc tính thì **xoá thật**
— chỉ bị chặn nếu đang được dùng.

### 3.7 Danh mục không xoá được khi còn sản phẩm

Kể cả sản phẩm đã lưu trữ vẫn giữ tham chiếu tới danh mục. Vì vậy:

> Danh mục có bất kỳ sản phẩm nào — kể cả đã lưu trữ — **không thể xoá**.
> Thao tác sẽ báo lỗi "Danh mục đang có sản phẩm sử dụng".

Tương tự với thương hiệu, thuộc tính và giá trị thuộc tính.

## 4. Danh mục phân cấp

### 4.1 Mô hình cây

Danh mục có thể lồng nhau bất kỳ sâu nào:

```text
Đồ gia dụng
├── Nhà bếp
│   ├── Nồi cơm điện
│   └── Máy xay sinh tố
└── Điện gia dụng
    └── Quạt
```

Danh mục cha không bắt buộc (danh mục gốc để trống).

### 4.2 Chống tạo vòng lặp

Quản trị **không** thể làm danh mục trở thành cháu của chính nó:

```text
A → B → C → A   (bị chặn)
A → A           (bị chặn)
```

Lý do tồn tại: nếu không chặn, phần xây cây danh mục sẽ lặp vô hạn và treo trang.

### 4.3 Ẩn danh mục cha cũng ẩn danh mục con

Nếu "Nhà bếp" bị ẩn thì "Nồi cơm điện" cũng **không hiện** trên trang khách — kể cả khi
"Nồi cơm điện" đang bật.

Danh mục con **không** được tự động nâng lên thành danh mục gốc.

**Vì sao?** Nếu không, việc ẩn một danh mục cha sẽ vô tình làm lộ hàng loạt danh mục con
mà quản trị tưởng đã ẩn cùng.

Cơ chế này áp dụng cho cả hai đường: xem cây danh mục, và mở trực tiếp một danh mục theo đường dẫn.

### 4.4 Quy tắc xoá

| Quy tắc | Kết quả |
|---|---|
| Danh mục còn danh mục con | ❌ Không xoá được |
| Danh mục còn sản phẩm (kể cả đã lưu trữ) | ❌ Không xoá được |
| Danh mục lá, không sản phẩm nào dùng | ✅ Xoá được |

## 5. Giá

### 5.1 Ba loại giá trên mỗi biến thể

| Tên | Ý nghĩa | Ai thấy |
|---|---|---|
| **Giá bán** | Số tiền khách trả | Khách + quản trị |
| **Giá niêm yết** | Giá gạch ngang khi đang giảm. Phải **lớn hơn hoặc bằng** giá bán | Khách + quản trị |
| **Giá nhập** | Tiền mua vào từ nhà cung cấp | **Chỉ quản trị** |

Nếu nhập giá niêm yết **nhỏ hơn** giá bán, hệ thống từ chối và báo lỗi.

### 5.2 Đơn vị tiền tệ

Mặc định `VND` (đồng). Được lưu cạnh mỗi mức giá và mỗi đơn hàng — để sau này thêm ngoại tệ
không phải sửa dữ liệu cũ.

### 5.3 Khoảng giá trên danh sách

Khi sản phẩm có nhiều biến thể với giá khác nhau, trang danh sách hiển thị khoảng
"từ 180.000đ đến 340.000đ" thay vì một con số.

## 6. Tồn kho

### 6.1 Ba con số

| Số | Ý nghĩa |
|---|---|
| **Tồn thực** | Số lượng đang có trong kho |
| **Đã giữ** | Số lượng đã người mua giữ lại, chưa trừ khỏi tồn thực |
| **Khả dụng** | Tồn thực − Đã giữ. Đây là con số khách quan thấy |

### 6.2 Ba mức cảnh báo

```mermaid
flowchart TD
    A[Tính khả dụng<br/>= tồn thực − đã giữ]
    A --> B{"Khả dụng ≤ 0<br/>VÀ không cho đặt trước?"}
    B -->|Có| C[HẾT HÀNG]
    B -->|Không| D{"Khả dụng ≤<br/>ngưỡng cảnh báo?"}
    D -->|Có| E[SẮP HẾT]
    D -->|Không| F[CÒN HÀNG]

    style C fill:#fde8e8,stroke:#b33434
    style E fill:#fdf3e0,stroke:#995c0d
    style F fill:#e6f0e9,stroke:#237a4a
```

| Mức | Khi nào | Kết quả |
|---|---|---|
| **Còn hàng** | Khả dụng > ngưỡng cảnh báo | Bình thường |
| **Sắp hết** | Khả dụng ≤ ngưỡng cảnh báo (mặc định 5) | Nên nhập thêm |
| **Hết hàng** | Khả dụng ≤ 0 và không cho đặt trước | Không thêm vào giỏ |

**Mức trạng thái được tính lúc chạy**, không lưu vào cơ sở dữ liệu — nên không bao giờ lệch
với số liệu thật.

### 6.3 Cho phép đặt trước

Với biến thể đánh dấu **cho phép đặt trước**, khách vẫn đặt được khi hết hàng. Khi đó tồn kho
có thể âm.

**Một điểm chưa nhất quán:** con số "khả dụng" vẫn hiển thị là 0 ngay cả khi đang cho phép đặt
trước, dù trạng thái hiển thị là "Sắp hết" chứ không phải "Hết hàng". Người mua có thể thấy
"0 còn lại" nhưng vẫn bấm được nút Mua.

### 6.4 Điều chỉnh tồn kho

Quản trị có 2 cách:

| Cách | Dùng khi |
|---|---|
| **Đặt số lượng** | Biết chính xác còn bao nhiêu (kiểm kê) |
| **Cộng/trừ một số** | Nhập thêm 50, hoặc hỏng 3 |

Hệ thống chặn đặt tồn kho âm, và chặn đặt tồn kho thấp hơn số đã giữ.

### 6.5 Vì sao thêm vào giỏ không giữ chỗ

Luồng hiện tại: **kiểm tra tồn kho khi thêm vào giỏ** → **trừ thật khi đặt hàng**.
Không có bước "giữ chỗ" ở giữa.

**Hệ quả đã biết:** nếu 2 người cùng thêm sản phẩm chỉ còn 1 cái vào giỏ, cả 2 đều thêm được.
Người đặt trước sẽ thành công, người còn lại báo hết hàng. Đây là hành vi chấp nhận được với
website bán lẻ, nhưng nếu bán sản phẩm giới hạn (vé sự kiện, voucher) thì phải bổ sung
bước giữ chỗ.

Cơ chế giữ chỗ **đã có sẵn trong mã** (hàm `reserve`) nhưng chưa được gọi ở đâu cả.

## 7. Giỏ hàng

### 7.1 Giỏ của khách chưa đăng nhập

Không cần đăng nhập vẫn giỏ được. Hệ thống tạo một **mã giỏ** ngẫu nhiên rồi lưu trong trình
duyệt bằng cookie (30 ngày) kèm một header.

Mỗi lần khách mở giỏ, mã đó được gửi lên. Hệ thống nhận diện giỏ bằng mã này.

### 7.2 Khi khách đăng nhập

Giỏ tạm được **gắn vào tài khoản**. Từ đó khách thấy giỏ đó ở mọi thiết bị khi đăng nhập.

Nếu khách đã có giỏ riêng trước khi đăng nhập, hệ thống dùng giỏ đã gắn tài khoản và bỏ qua
giỏ tạm.

### 7.3 Một biến thể chỉ có một dòng trong giỏ

Thêm cùng một biến thể lần nữa ⇒ **cộng dồn số lượng**, không tạo dòng mới.

Kiểm tra tồn kho dựa trên **tổng** trong giỏ, không chỉ phần vừa thêm. Giỏ đang có 3 mà
thêm 2 vào chỉ còn 4 ⇒ báo lỗi, không phải cho lên tới 5 rồi mới báo.

### 7.4 Giá trong giỏ không tự đổi

```text
10:00  Khách thêm vào giỏ          → lưu giá 180.000đ
14:00  Quản trị tăng giá lên 200.000đ
16:00  Khách bấm đặt hàng          → vẫn tính 180.000đ
```

Khách phải xoá rồi thêm lại vào giỏ để nhận giá mới.

**Đây là chủ ý hay sơ suất?** Có thể là chủ ý bảo vệ khách (giá không đột ngột tăng giữa
chừng). Nhưng cũng có thể là do chưa ai nghĩ tới. Cần maintainer xác nhận.

### 7.5 Giỏ không tự xoá

Giỏ hàng không có thời hạn. Giỏ bỏ quên sẽ tồn tại vô hạn.

## 8. Đặt hàng

### 8.1 Quy trình

```mermaid
sequenceDiagram
    participant K as Khách
    participant H as Hệ thống
    participant KHO as Kho

    K->>H: Bấm "Đặt hàng"
    H->>H: Giỏ có trống không?
    alt Giỏ trống
        H-->>K: Lỗi "không thể đặt hàng với giỏ trống"
    end
    loop Từng món trong giỏ
        H->>KHO: Trừ số lượng
        alt Không đủ hàng
            KHO-->>H: Lỗi
            H-->>K: Lỗi "không đủ hàng"
        end
    end
    H->>H: Tạo mã đơn: HS-20261002-A1B2C3
    H->>H: Lưu đơn + chép chi tiết từng món
    H->>H: Xoá sạch giỏ
    H-->>K: Xác nhận đơn hàng
```

**Tất cả trong một giao dịch:** nếu bất kỳ bước nào lỗi, mọi thay đổi trước đó đều được hoàn tác
— kể cả phần trừ tồn kho.

### 8.2 Mã đơn hàng

Dạng: `HS-` + ngày (8 chữ số) + `-` + 6 chữ.

```text
HS-20261002-A1B2C3
│   │        └── 6 ký tự ngẫu nhiên
│   └── ngày đặt hàng
└── tiền tố HomeStore
```

Khách dùng mã này để tra cứu đơn mà **không cần đăng nhập**.

### 8.3 Ảnh chụp lại thông tin

Khi lưu đơn, hệ thống **chép lại** tên sản phẩm, tên biến thể, mã sản phẩm, đường dẫn ảnh,
giá — kể cả thông tin thuộc tính (màu, dung tích) dưới dạng JSON.

**Vì sao?** Để khi quản trị đổi tên sản phẩm hoặc tăng giá, đơn hàng cũ **vẫn hiển thị đúng
như lúc khách đặt**. Đây là nguyên tắc kế toán cơ bản: chứng từ không bị sửa sau này.

### 8.4 Phí vận chuyển và giảm giá

**Chưa có.** Hai khoản này luôn bằng 0. Tổng tiền = tiền hàng.

Có cột sẵn trong cơ sở dữ liệu nên khi triển khai tính năng không cần đổi cấu trúc bảng.

### 8.5 Đặt hàng không cần đăng nhập

Khách có thể đặt hàng khi chưa đăng nhập. Đơn hàng sẽ không gắn với tài khoản nào — nên sau này
khách đó không thấy đơn trong "Lịch sử mua hàng".

## 9. Trạng thái đơn hàng

```mermaid
stateDiagram-v2
    [*] --> Chờ_xác_nhận: Khách đặt hàng
    Chờ_xác_nhận --> Đã_xác_nhận: Quản trị xác nhận
    Đã_xác_nhận --> Đang_đóng_gói: Quản trị đóng gói
    Đang_đóng_gói --> Đã_gửi: Bàn giao vận chuyển
    Đã_gửi --> Đã_giao: Khách nhận hàng

    Chờ_xác_nhận --> Đã_hủy: Quản trị hủy
    Đã_xác_nhận --> Đã_hủy: Quản trị hủy
    Đang_đóng_gói --> Đã_hủy: Quản trị hủy
    Đã_gửi --> Đã_hủy: Quản trị hủy

    Đã_hủy --> [*]
    Đã_giao --> [*]
```

| Trạng thái | Nghĩa |
|---|---|
| **Chờ xác nhận** | Vừa đặt, chưa ai xử lý |
| **Đã xác nhận** | Quản trị đã nhận đơn |
| **Đang đóng gói** | Đang chuẩn bị hàng |
| **Đã gửi** | Đã bàn giao cho đơn vị vận chuyển |
| **Đã giao** | Khách đã nhận |
| **Đã hủy** | Không thực hiện |

### 9.1 Hủy đơn ⇒ hoàn kho

Khi quản trị chuyển đơn sang "Đã hủy", hệ thống **tự động cộng lại** số lượng đã trừ cho
từng món.

Bấm hủy lần thứ hai (khi đơn đã hủy) sẽ không hoàn kho thêm.

### 9.2 ⚠️ Lỗi: hủy 2 lần sẽ hoàn kho 2 lần

Hệ thống **không** có quy tắc chặn chuyển trạng thái sai thứ tự. Quản trị có thể:

```text
Chờ xác nhận → Đã hủy      (hoàn kho +10)
Đã hủy → Đã gửi            (không chặn)
Đã gửi → Đã hủy            (hoàn kho +10 lần nữa)
```

⇒ Một đơn 10 sản phẩm hoàn kho 20.

**Đây là bug thật**, đọc code là thấy. Xem KI-08 trong
[`AI_CURRENT_STATE.md`](AI_CURRENT_STATE.md).

### 9.3 Trạng thái thanh toán

Tách khỏi trạng thái đơn vì chúng tiến triển độc lập:

| Trạng thái | Nghĩa |
|---|---|
| **Chờ thanh toán** | Mặc định khi tạo đơn |
| **Đã thanh toán** | Đã nhận tiền |
| **Thất bại** | Thanh toán không thành công |
| **Đã hoàn tiền** | Đã trả lại khách |

### 9.4 Phương thức thanh toán — có tên nhưng chưa dùng

| Lựa chọn | Thực trạng |
|---|---|
| Thanh toán khi nhận hàng | ✅ Hoạt động (đơn vị vận chuyển thu tiền) |
| Chuyển khoản ngân hàng | ⚠️ Có tên nhưng chưa có mã ngân hàng trong hệ thống |
| Ví điện tử | ❌ Chưa tích hợp |
| Ví di động | ❌ Chưa tích hợp |

Mọi lựa chọn đều tạo đơn ở trạng thái "Chờ thanh toán". Không có cổng thanh toán trực tuyến nào.

Trang "Cài đặt thanh toán" trong quản trị lưu cấu hình vào trình duyệt của người dùng, **không lưu
lên máy chủ**.

## 10. Tài khoản

### 10.1 Đăng ký

| Trường | Quy tắc |
|---|---|
| Họ tên | Bắt buộc, tự động gộp khoảng trắng thừa |
| Email | Bắt buộc, hợp lệ, **không phân biệt hoa thường** (`Anh@abc.com` = `anh@abc.com`) |
| Mật khẩu | Bắt buộc, phải xác nhận khớp |

Tài khoản mới **luôn** là khách hàng, không có lựa chọn đăng ký làm quản trị.

### 10.2 Đăng nhập và bảo mật

- Mật khẩu lưu ở dạng băm, không ai đọc được mật khẩu gốc
- Khi đăng nhập sai, thông báo **luôn giống nhau** cho cả "sai email" và "sai mật khẩu" —
  để không dò được tài khoản nào tồn tại
- Quản trị có thể **khoá** tài khoản; tài khoản bị khoá không đăng nhập được

### 10.3 Giới hạn hiện tại

| Chưa có | Hệ quả |
|---|---|
| Quên mật khẩu | Form chỉ giả lập, không gửi email |
| Đặt lại mật khẩu | Như trên |
| Tự đổi mật khẩu | **Có trong hệ thống nhưng bị chặn bởi lỗi cấu hình** — xem KI-02 |
| Sửa họ tên | Cũng bị chặn như trên |
| Xoá tài khoản | Không có |
| Xác thực email | Không có |

### 10.4 Tài khoản quản trị mặc định

Khi ứng dụng khởi động lần đầu, hệ thống tự tạo tài khoản quản trị với mật khẩu ghi sẵn trong
mã nguồn.

**Đây là vấn đề bảo mật nghiêm trọng** vì hai lý do:

1. Mật khẩu đó nằm trong mã nguồn và đã được ghi trong tài liệu vận hành ⇒ bất kỳ ai đọc
   repository đều biết.
2. **Mỗi lần khởi động ứng dụng, mật khẩu bị ghi đè về giá trị đó.** Tức là kể cả khi quản trị
   đã đổi mật khẩu, lần khởi động tiếp theo lại mất.

Ngoài ra một địa chỉ email cá nhân trong mã nguồn cũng **tự động** được nâng lên quyền quản
trị mỗi lần khởi động.

Xem KI-03 và KI-14.

## 11. Đơn vị hành chính

Địa chỉ giao hàng gồm 4 cấp:

| Cấp | Bắt buộc | Ghi chú |
|---|---|---|
| Số nhà + đường | ✅ | — |
| Phường/Xã | Không | Cho phép bỏ trống |
| Quận/Huyện | ✅ | — |
| Tỉnh/Thành phố | ✅ | — |
| Quốc gia | — | Mặc định `VN`, không cho nhập |

## 12. Ngoại lệ và nợ kỹ thuật trong nghiệp vụ

### 12.1 Nợ kỹ thuật ảnh hưởng trải nghiệm mua hàng

| # | Vấn đề | Ảnh hưởng |
|---|---|---|
| 1 | Không có bước "giữ chỗ" khi thêm vào giỏ | Hai người tranh nhau sản phẩm cuối cùng |
| 2 | Giá trong giỏ không tự cập nhật | Có thể mua nhầm giá cũ (hoặc có lợi) |
| 3 | Không chặn chuyển trạng thái đơn sai | Hoàn kho 2 lần |
| 4 | Không có trang chi tiết đơn theo mã yêu cầu đăng nhập | Ai có mã đơn cũng xem được thông tin khách |
| 5 | Không có phí vận chuyến | Tổng tiền không phản ánh thực tế |
| 6 | Danh sách sản phẩm tải tối đa 100 rồi lọc tại trình duyệt | Chậm khi kho lớn |
| 7 | Danh mục hiển thị lấy từ mã frontend, không lấy từ database | Sửa danh mục trên server không phản ánh lên trang chủ ngay |

### 12.2 Chỗ dễ hiểu nhầm

| Nhầm | Thực tế |
|---|---|
| Xoá sản phẩn = xoá khỏi database | Chỉ chuyển sang "Lưu trữ", **không** khôi phục được |
| "Tạm ẩn" chỉ ẩn khỏi trang chủ | Ẩn khỏi **mọi** trang, và không mua được nữa |
| Danh mục cha ẩn thì con tự lên thành gốc | **Không** — cả cây bị ẩn |
| Trạng thái tồn kho được lưu trong database | Tính lúc chạy, không lưu |
| Danh sách yêu thích lưu trên tài khoản | Lưu trong trình duyệt, **không** đồng bộ |
| Đơn hàng lưu tên/giá sản phẩm "tĩnh" | Lưu **bản chụp** tại thời điểm đặt — có chủ ý |

## 13. Sơ đồ tổng thể

```mermaid
flowchart TD
    subgraph B["Bán hàng"]
        C[Danh mục] --> P[Sản phẩm]
        B2[Thương hiệu] --> P
        A[Thuộc tính] --> PA[Gán cho sản phẩm]
        PA --> P
        P --> V[Biến thể]
        PA --> V
        V --> I[Tồn kho]
        V --> M[Ảnh]
        V --> CA[Giỏ hàng]
        CA --> O[Đơn hàng]
        I --> O
    end

    subgraph KH["Khách hàng"]
        U[Tài khoản] --> CA
        U --> O
    end

    subgraph AD["Quản trị"]
        AD1[Quản lý danh mục] --> C
        AD2[Quản lý sản phẩm] --> P
        AD3[Điều chỉnh tồn kho] --> I
        AD4[Xử lý đơn hàng<br/>+ hoàn kho khi hủy] --> O
        AD5[Khóa tài khoản] --> U
    end

    O -.->|"chuyển trạng thái<br/>trả kho"| I

    style B fill:#e6f0e9
    style KH fill:#eef
    style AD fill:#f0e8d7
```

## 14. Quy tắc nghiệp vụ không nên "lật ngược"

Các quyết định này có chủ ý. Chi tiết kèm bằng chứng: [`AI_CHANGELOG.md`](AI_CHANGELOG.md).

| # | Quyết định | Vì sao |
|---|---|---|
| 1 | Không xoá cứng sản phẩm và biến thể | Đơn hàng cũ cần tham chiếu |
| 2 | Ẩn danh mục cha kéo theo ẩn cả cây con | Tránh vô tình lộ danh mục con |
| 3 | Ảnh chụp thông tin tại thời điểm đặt hàng | Chứng từ không bị sửa sau |
| 4 | Thông báo lỗi đăng nhập luôn giống nhau | Chống dò tài khoản |
| 5 | Email không phân biệt hoa thường | `Anh@abc.com` và `anh@abc.com` là một người |
| 6 | Không cho tạo biến thể dùng thuộc tính chưa gán cho sản phẩm | Bảo đảm dữ liệu biến thể luôn hợp lệ |
| 7 | Giá niêm yết phải ≥ giá bán | Tránh hiển thị giảm giá sai |
| 8 | Chỉ quản trị thấy giá nhập | Bảo mật thông tin chi phí |
| 9 | Không có khôi phục sản phẩm đã lưu trữ | Tính đơn giản; nếu cần thì phải thiết kế lại |
