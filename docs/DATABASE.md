# DATABASE

> Schema theo nhóm nghiệp vụ. Đặc tả kèm `file:line`: [`AI_DATABASE.md`](AI_DATABASE.md).

## 1. Tổng quan

| Mục | Giá trị |
|---|---|
| Hệ quản trị | **Microsoft SQL Server 2022** |
| Chạy trong | Docker (`infrastructure/docker-compose.yml`) |
| Cổng | `1433` |
| Database | `HomeStoreDb` |
| Schema | `dbo` |
| **Số bảng** | **22** |
| Khoá ngoại | **27** |
| Index | **32** |
| Công cụ migration | **Flyway** — **26** file `V1`…`V26`, đã áp dụng hết |
| Dữ liệu mẫu | **KHÔNG có** — phải nhập tay |

**Không có** cột nào cho "chi nhánh" hay "nhiều chủ cửa hàng". Đây là mô hình một cửa hàng.

## 2. Bảng theo nhóm nghiệp vụ

### Nhóm 1 — Danh mục & thương hiệu

Mô tả **cây phân cấp** sản phẩm.

| Bảng | Ý nghĩa |
|---|---|
| `categories` | Danh mục, hỗ trợ lồng nhau bằng cột `parent_id` |
| `brands` | Thương hiệu — danh sách phẳng, không phân cấp |

```text
categories                          brands
├── id                              ├── id
├── parent_id ──┐                   ├── name      (duy nhất toàn cục)
├── name                           ├── slug      (duy nhất toàn cục)
├── slug  (duy nhất toàn cục)       ├── logo_url
├── description, image_url          ├── website_url  (chỉ http/https)
├── sort_order                      ├── sort_order
├── is_active   ← quyết định hiện   ├── is_active
├── seo_title, seo_description      ├── seo_title, seo_description
└── created_at, updated_at          └── created_at, updated_at
```

**Quan hệ:** `categories` tự tham chiếu chính nó (`parent_id` trỏ tới `id` của bảng này).
`brands` không có quan hệ này.

### Nhóm 2 — Thuộc tính

Khai báo **thuộc tính có thể dùng** và các **giá trị** của chúng.

| Bảng | Ý nghĩa |
|---|---|
| `attributes` | Định nghĩa thuộc tính (Màu sắc, Dung tích, Công suất…) |
| `attribute_values` | Các lựa chọn của một thuộc tính (Đen, Trắng…) |

```text
attributes
├── id
├── name       (duy nhất toàn cục)
├── slug       (duy nhất toàn cục)
└── is_active, sort_order, ...
    │
    │  attribute_id
    ▼
attribute_values
├── id
├── attribute_id
├── value   (duy nhất TRONG attribute này)
├── slug    (duy nhất TRONG attribute này)
└── is_active, sort_order, ...
```

**Điểm cần hiểu:** "Đen" có thể tồn tại dưới cả thuộc tính "Màu sắc" và thuộc tính "Hoàn thiện".
Ràng buộc duy nhất **trong phạm vi thuộc tính cha**, không phải toàn cục.

**Xoá:** không xoá được thuộc tính nếu còn giá trị con. Không xoá được giá trị nếu đang được
dùng bởi một sản phẩm.

### Nhóm 3 — Sản phẩm

Lõi của danh mục sản phẩm.

| Bảng | Ý nghĩa |
|---|---|
| `products` | Sản phẩm — thông tin chung cho mọi biến thể |
| `product_variants` | Biến thể — chứa mã sản phẩm và giá |
| `product_media` | Hình ảnh / video |
| `inventory_items` | Tồn kho (nhóm 4) |

```text
products                        product_variants
├── id                          ├── id
├── category_id  (bắt buộc)    ├── product_id
├── brand_id     (tuỳ chọn)     ├── sku          (duy nhất toàn cục)
├── name     (KHÔNG duy nhất)   ├── barcode
├── slug     (duy nhất toàn cục)├── title
├── description                  ├── price, compare_at_price, cost_price
├── status  ← trạng thái hiển thị ├── currency
├── seo_*                        ├── status     ← trạng thái bán được
└── created_at, updated_at,      ├── sort_order
    archived_at  ← khi lưu trữ   └── archived_at
```

**Điểm cần hiểu:** hai bảng này có **hai trạng thái khác nhau, không liên quan**:

| | Ý nghĩa | Giá trị |
|---|---|---|
| `products.status` | Sản phẩm có hiển thị không | `DRAFT`, `ACTIVE`, `INACTIVE`, `ARCHIVED` |
| `product_variants.status` | Phiên bản có bán được không | `DRAFT`, `ACTIVE`, `INACTIVE`, `ARCHIVED` |

Khách chỉ mua được khi **cả hai** đều `ACTIVE`.

### Nhóm 4 — Gán thuộc tính cho sản phẩm

Nối thuộc tính với sản phẩm cụ thể.

| Bảng | Ý nghĩa |
|---|---|
| `product_attributes` | Sản phẩm này có thuộc tính "Màu sắc" |
| `product_attribute_values` | Sản phẩm này cho phép chọn giá trị nào |
| `variant_attribute_values` | Biến thể này chọn giá trị nào |

```text
attributes ──┐
             │
products ────┼──► product_attributes ──┬──► product_attribute_values ──┐
             │         │                │                                    │
             │         │                └──► variant_attribute_values ◄────┤
             │         │                             ▲                       │
             ▼         │                             │                       │
      product_variants ┘─────────────────────────────┴───────────────────────┘
                                     │
                             attribute_values ──┘
```

**Quan sát quan trọng:** `variant_attribute_values` trỏ tới `product_attributes.id`,
**không** trỏ thẳng tới `attributes.id`.

⇒ Một biến thể chỉ được dùng giá trị của thuộc tính **đã gán cho sản phẩm cha**.
Đây là ràng buộc quan trọng để dữ liệu biến thể luôn hợp lệ.

Ràng buộc duy nhất:

```text
Một sản phẩm chỉ gán MỘT LẦN mỗi thuộc tính   → product_attributes (product_id, attribute_id) duy nhất
Một lần gán chỉ chọn MỘT giá trị mỗi thuộc tính → variant_attribute_values (variant_id, product_attribute_id) duy nhất
```

### Nhóm 5 — Tài khoản

| Bảng | Ý nghĩa |
|---|---|
| `user_accounts` | Khách hàng, nhân viên và chủ shop dùng chung một bảng |
| `staff_parts` | Nhân viên nào được mở phần nào, mỗi phần một dòng |
| `shop_changes` | Nhật ký: ai sửa giá, số lượng, hủy đơn, đổi đợt giảm giá, giá trị cũ và mới |

```text
user_accounts
├── id
├── full_name
├── email          (duy nhất toàn cục)
├── password_hash  ← băm, KHÔNG lưu mật khẩu gốc
├── role           ← 'CUSTOMER', 'STAFF' hoặc 'ADMIN' (chủ shop)
├── must_change_password  ← đang dùng mật khẩu tạm
├── credentials_version   ← tăng khi đổi mật khẩu, phiên cũ hết hiệu lực
├── is_active      ← khoá tài khoản
└── created_at, updated_at
```

Có **3 vai trò**, dùng chung bảng này.

Bảng này cũng là **bảng cha** cho `carts` và `orders` — nên xoá tài khoản sẽ ảnh hưởng tới
chúng (xem mục "Quy tắc xoá").

### Nhóm 6 — Tồn kho

| Bảng | Ý nghĩa |
|---|---|
| `inventory_items` | Tồn kho của một biến thể |

```text
inventory_items
├── id
├── variant_id   (duy nhất → mỗi biến thể có ĐÚNG 1 dòng tồn kho)
├── sku          (duy nhất — chép lại từ biến thể)
├── quantity_on_hand    ← tồn thực
├── reserved_quantity   ← đã giữ
├── low_stock_threshold ← ngưỡng cảnh báo, mặc định 5
├── allow_backorder     ← cho đặt trước khi hết hàng
└── created_at, updated_at
```

**Không có cột trạng thái.** Trạng thái (Còn hàng / Sắp hết / Hết hàng) được **tính lúc chạy**
từ `quantity_on_hand - reserved_quantity` so với `low_stock_threshold`.

**Quan sát cần lưu ý:** `sku` bị lưu ở **3 bảng** (`product_variants`, `inventory_items`,
`order_items`). Bảng `inventory_items` và `product_variants` mỗi bảng có ràng buộc duy nhất
riêng. Hệ thống **chép** mã sản phẩm sang bảng tồn kho 1 lần rồi không cập nhật nữa ⇒ nếu
quản trị đổi mã sản phẩm của biến thể, bảng tồn kho sẽ **lệch**. Xem KI-19.

### Nhóm 7 — Giỏ hàng

| Bảng | Ý nghĩa |
|---|---|
| `carts` | Giỏ hàng (cả của khách chưa đăng nhập) |
| `cart_items` | Từng món trong giỏ |

```text
carts
├── id
├── user_id       (NULL nếu khách chưa đăng nhập)
├── session_token (duy nhất — mã định danh giỏ của khách vãng lai)
├── currency      ← mặc định VND
└── created_at, updated_at
    │
    │  cart_id  (xoá giỏ ⇒ xoá luôn món, tự động)
    ▼
cart_items
├── id
├── cart_id
├── variant_id
├── quantity      (> 0)
├── unit_price    ← GIÁ CHỐT tại lúc thêm vào giỏ
└── created_at, updated_at
```

**Hai cơ chế bảo vệ quan trọng:**

1. `session_token` duy nhất — mỗi giỏ khách vãng lai có một mã riêng
2. `(cart_id, variant_id)` duy nhất — một biến thể chỉ có 1 dòng trong giỏ; thêm lại sẽ cộng dồn

**Quan sát:** cột `user_id` **không** có ràng buộc duy nhất, chỉ có index thường. Về lý thuyết
một tài khoản có thể có nhiều giỏ. Hệ thống luôn lấy giỏ đầu tiên tìm thấy. Xem KI-18.

Khi khách đăng nhập, `user_id` được gán vào giỏ vãng lai ⇒ giỏ đó trở thành của họ.

### Nhóm 8 — Đơn hàng

| Bảng | Ý nghĩa |
|---|---|
| `orders` | Đơn hàng |
| `order_items` | Từng món trong đơn — **bản chụp** dữ liệu tại thời điểm đặt |

```text
orders
├── id
├── order_number  (duy nhất — mã khách dùng để tra cứu)
├── user_id       (NULL nếu đặt không cần đăng nhập)
├── customer_name, customer_email, customer_phone
├── shipping_address_line1, shipping_ward,
│   shipping_district, shipping_province, shipping_country
├── order_notes
├── payment_method   ← COD / BANK_TRANSFER / VNPAY / MOMO
├── payment_status   ← PENDING / PAID / FAILED / REFUNDED
├── order_status     ← 6 trạng thái
├── currency
├── subtotal, shipping_fee, discount_amount, total_amount
└── created_at, updated_at
    │
    │  order_id  (xoá đơn ⇒ xoá luôn chi tiết)
    ▼
order_items
├── id
├── order_id
├── variant_id, product_id
├── product_name, product_slug   ← ẢN CHỤP, không phải khoá ngoại tên
├── variant_title, sku            ← ẢN CHỤP
├── thumbnail_url                 ← ẢN CHỤP
├── unit_price, quantity, line_total
├── attributes_json               ← thuộc tính dạng JSON
└── created_at
```

### 8.1 Vì sao `order_items` chép lại thay vì chỉ lưu khoá ngoại

`order_items` lưu **cả** `product_name`, `product_slug`, `variant_title`, `sku`,
`thumbnail_url`, `unit_price` — đều là **bản chụp tại thời điểm đặt hàng**, không phải
dữ liệu lấy từ bảng gốc.

**Vì sao?** Vì đơn hàng là chứng từ. Nếu quản trị sau này:

- đổi tên sản phẩm → đơn cũ phải vẫn hiện tên cũ
- tăng giá → đơn cũ phải vẫn hiện giá cũ
- xoá ảnh → đơn cũ phải vẫn có ảnh

Nếu chỉ lưu khoá ngoại, lịch sử đơn hàng sẽ thay đổi theo dữ liệu hiện tại — sai.

`attributes_json` cùng nguyên tắc: lưu thuộc tính (màu, dung tích) dạng chuỗi JSON tại thời điểm đặt.

### 8.2 Ba giá trị cột không có ràng buộc

| Cột | Giá trị hợp lệ | Có ràng buộc `CHECK`? |
|---|---|---|
| `products.status` | 4 giá trị | ✅ Có |
| `product_variants.status` | 4 giá trị | ✅ Có |
| `product_media.media_type` | 2 giá trị | ✅ Có |
| `user_accounts.role` | 3 giá trị | ✅ Có |
| **`orders.order_status`** | 6 giá trị | ❌ **KHÔNG** |
| **`orders.payment_status`** | 4 giá trị | ❌ **KHÔNG** |
| **`orders.payment_method`** | 4 giá trị | ❌ **KHÔNG** |

⇒ Nếu có script hoặc lệnh SQL chạy tay ghi sai giá trị vào 3 cột cuối, database sẽ nhận
không báo lỗi. Sửa bằng migration `V14`.

## 3. Quyết định thiết kế đáng biết

| # | Quyết định | Vì sao | Hệ quả khi muốn đổi |
|---|---|---|---|
| 1 | Sản phẩm/biến thể **không bao giờ xoá cứng**, chỉ chuyển `ARCHIVED` | Đơn hàng cũ tham chiếu tới | Muốn khôi phục phải viết tính năng mới |
| 2 | Không có cột `status` cho tồn kho | Trạng thái phải luôn khớp số liệu thật | Thêm cột trạng thái ⇒ phải đồng bộ bằng trigger |
| 3 | Mọi cột enum có ràng buộc `CHECK` | DB chặn giá trị lạ | Bỏ ràng buộc = để lọt dữ liệu sai |
| 4 | Có ràng buộc kiểm tra tính nhất quán khi lưu trữ | `ARCHIVED` phải có mốc thời gian lưu trữ | Bỏ = mất tính nhất quán |
| 5 | Quan hệ cha–con dùng `ON DELETE NO ACTION` hoặc `SET NULL` | Không mất dữ liệu ngoài ý muốn | Đổi sang `CASCADE` = xoá hàng loạt |
| 6 | Chỉ giỏ hàng và chi tiết đơn mới `ON DELETE CASCADE` | Hai bảng này luôn thuộc về bảng cha | — |
| 7 | Khóa chính dùng `BIGINT` với `IDENTITY` | Dự phòng tăng trưởng | — |
| 8 | Số tiền dùng `DECIMAL(19,2)` | 17 chữ số nguyên + 2 thập phân | Đổi tỷ lệ tiền tệ cần migration |
| 9 | Mốc thời gian dùng `DATETIME2(3)` | Giữ mili giây, không phụ thuộc định dạng | — |
| 10 | Không có bảng nối nhiều-nhiều giữa sản phẩm và danh mục | Một sản phẩm thuộc **đúng một** danh mục | Thêm "sản phẩm nhiều danh mục" cần bảng mới |

### 3.1 Ràng buộc kiểm tra tính nhất quán khi lưu trữ

Hai bảng có cặp ràng buộc:

```sql
-- products (V5)
CHECK (
    (status = 'ARCHIVED' AND archived_at IS NOT NULL) OR
    (status <> 'ARCHIVED' AND archived_at IS NULL)
)

-- product_variants (V8) — giống hệt
```

**Ý nghĩa:** nếu trạng thái là "đã lưu trữ" thì bắt buộc phải có mốc thời gian, và ngược lại
nếu không lưu trữ thì mốc thời gian phải là rỗng.

Ràng buộc này **tự bảo đảm tính nhất quán ở tầng database** — kể cả khi có ai đó sửa dữ liệu
bằng công cụ ngoài. Mã Java cũng kiểm tra, tức là kiểm tra ở cả hai nơi.

### 3.2 Cột không được đặt tên trùng từ khoá

Tất cả cột dùng `snake_case` tiếng Anh, không trùng từ khoá SQL của SQL Server.

Nếu sau này thêm bảng cột tên `value` — **đã có** ở `attribute_values.value` — SQL Server
cho phép vì không phải từ khoá, nhưng nên viết `[value]` trong câu SQL gốc để an toàn.

## 4. Quy tắc xoá

| Bảng | Xoá được khi |
|---|---|
| `products` | ❌ **KHÔNG BAO GIỜ** — chỉ lưu trữ |
| `product_variants` | ❌ **KHÔNG BAO GIỜ** — chỉ lưu trữ |
| `categories` | Không còn danh mục con **và** không còn sản phẩm tham chiếu (kể cả sản phẩm đã lưu trữ) |
| `brands` | Không còn sản phẩm tham chiếu |
| `attributes` | Không còn giá trị con **và** không còn sản phẩm nào gán |
| `attribute_values` | Không còn sản phẩm nào gán giá trị này |
| `product_attributes` | Không còn giá trị gán nào |
| `product_attribute_values` | ✅ Xoá tự do |
| `variant_attribute_values` | ✅ Xoá tự do |
| `product_media` | ✅ Xoá tự do |
| `inventory_items` | ✅ Xoá tự do |
| `carts` | ✅ Xoá tự do (xoá kèm món) |
| `cart_items` | ✅ Xoá tự do |
| `orders` | ⚠️ Xoá được nhưng xoá kèm chi tiết — **không có chức năng này trong giao diện** |
| `order_items` | ✅ Xoá tự do |
| `user_accounts` | ⚠️ Giỏ hàng và đơn hàng sẽ mất liên kết (giữ nguyên dữ liệu, xoá khoá) |

### 4.1 Vì sao danh mục còn sản phẩm đã lưu trữ vẫn không xoá được

Sản phẩm đã lưu trữ vẫn giữ khoá tới danh mục. Nếu cho xoá danh mục, khoá đó sẽ hỏng —
mà `order_items` còn tham chiếu tới sản phẩm đó.

⇒ Đây là hệ quả trực tiếp của quyết định "không xoá cứng sản phẩm".

**Nếu thực sự cần dọn dữ liệu**, phải xoá hoặc đổi danh mục của các sản phẩm đã lưu trữ
trước. Hiện chưa có công cụ hỗ trợ việc này trong giao diện quản trị.

## 5. Quy trình thêm migration an toàn

### 5.1 Trước khi viết

```text
□ Migration kế tiếp là V27 (V1…V26 đã áp dụng hết)
□ Đọc lại schema hiện tại trong database để chắc chắn
□ Nếu thêm cột enum mới → kèm ràng buộc CHECK
□ Nếu đổi tên constraint → kiểm tra code có dò tên cũ không
□ Nếu đổi tên bảng/cột → cập nhật @Entity, @Query, JDBC SQL thủ công
□ Ước lượng kích thước: bảng > 1 triệu dòng thì cân nhắc tách nhỏ
```

### 5.2 Viết

```sql
-- V14__ten_mo_ta.sql
-- Mục đích: ...
-- Ảnh hưởng: ...

ALTER TABLE dbo.orders
ADD CONSTRAINT CK_orders_order_status CHECK (
    order_status IN ('PENDING','CONFIRMED','PROCESSING','SHIPPED','DELIVERED','CANCELLED')
);
GO
```

| Quy tắc | Vì sao |
|---|---|
| Tên `V<số>__<mô_tả>.sql`, mô tả dùng `snake_case` | Hệ thống kiểm tra tên file có đúng không |
| Kết thúc mỗi nhóm lệnh bằng `GO` | SQL Server cần phân tách lô |
| Tên ràng buộc có tiền tố `CK_`/`FK_`/`UX_`/`IX_`/`DF_` | Nhất quán, dễ tra cứu |
| Comment `--` giải thích vì sao | Người đọc sau 6 tháng cần biết lý do |
| Không sửa/xoá file `V<n>` cũ | Hệ thống so "dấu vân tay" nội dung file |

### 5.3 Chạy

```powershell
# 1. Chạy app — Flyway tự áp dụng migration
.\run-api.ps1

# 2. Kiểm tra log
```

```text
Đúng:  Migrating schema "dbo" to version "14 - ten_mo_ta"
Sai:   Validate failed: Migration checksum mismatch for migration version 5
```

Lỗi checksum = đã sửa file `V<n>` cũ. Không có cách sửa từ phía mã — phải khôi phục lại
đúng nội dung gốc.

> `clean-disabled: true` ⇒ **không** có `flyway clean`. Muốn thử lại từ đầu thì phải xoá
> database bằng tay.

### 5.4 Xác minh trên database thật

```sql
-- Kiểm tra phiên bản hiện tại
SELECT version, description, success FROM flyway_schema_history ORDER BY installed_rank;

-- Đếm bảng
SELECT COUNT(*) FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_TYPE = 'BASE TABLE';

-- Kiểm tra ràng buộc CHECK của một cột
SELECT name, definition FROM sys.check_constraints WHERE parent_object_id = OBJECT_ID('dbo.orders');

-- Kiểm tra index
SELECT name, type_desc FROM sys.indexes WHERE object_id = OBJECT_ID('dbo.products');
```

### 5.5 Khi cần hoàn tác

Không có rollback script. Cách duy nhất là viết `V<n+1>` sửa ngược.

Đây là đánh đổi có chủ ý của việc dùng migration chỉ tiến.

## 6. Truy vấn mẫu

### 6.1 Sản phẩm đang bán kèm khoảng giá

```sql
SELECT
    p.id,
    p.name,
    MIN(v.price) AS gia_thap_nhat,
    MAX(v.price) AS gia_cao_nhat,
    COUNT(v.id)  AS so_bien_the
FROM products p
JOIN product_variants v ON v.product_id = p.id
WHERE p.status = 'ACTIVE'
  AND v.status = 'ACTIVE'
GROUP BY p.id, p.name
ORDER BY p.created_at DESC;
```

### 6.2 Sản phẩm sắp hết

```sql
SELECT
    v.sku,
    v.title,
    i.quantity_on_hand,
    i.reserved_quantity,
    (i.quantity_on_hand - i.reserved_quantity) AS kha_dung,
    i.low_stock_threshold
FROM inventory_items i
JOIN product_variants v ON v.id = i.variant_id
WHERE (i.quantity_on_hand - i.reserved_quantity) <= i.low_stock_threshold
  AND v.status = 'ACTIVE'
ORDER BY (i.quantity_on_hand - i.reserved_quantity);
```

### 6.3 Doanh thu theo trạng thái thanh toán

```sql
SELECT
    payment_status,
    COUNT(*)        AS so_don,
    SUM(total_amount) AS tong_tien
FROM orders
WHERE order_status <> 'CANCELLED'
GROUP BY payment_status;
```

### 6.4 Sản phẩm không còn bán được vì thuộc tính chưa gán

Kiểm tra ràng buộc "biến thể chỉ dùng thuộc tính đã gán cho sản phẩm":

```sql
SELECT vav.id, vav.variant_id, vav.product_attribute_id
FROM variant_attribute_values vav
LEFT JOIN product_attributes pa ON pa.id = vav.product_attribute_id
WHERE pa.id IS NULL;
```

Kết quả rỗng = dữ liệu đúng.

### 6.5 Khách hàng và tổng chi tiêu

```sql
SELECT
    u.id, u.full_name, u.email, u.is_active,
    COUNT(o.id) AS so_don,
    SUM(o.total_amount) AS tong_chi
FROM user_accounts u
LEFT JOIN orders o
       ON o.user_id = u.id
      AND o.order_status <> 'CANCELLED'
WHERE u.role = 'CUSTOMER'
GROUP BY u.id, u.full_name, u.email, u.is_active
ORDER BY tong_chi DESC;
```

> **Lưu ý:** hệ thống hiện tính "tổng chi tiêu" cho cả đơn chưa thanh toán
> (`PENDING`) — chỉ loại trừ đơn đã hủy. Nếu muốn chỉ tính đơn đã thu tiền, thêm điều kiện
> `AND o.payment_status = 'PAID'`. Xem KI / câu hỏi Q5.

### 6.6 Giỏ hàng bị bỏ quên

```sql
SELECT
    c.id,
    c.user_id,
    c.created_at,
    c.updated_at,
    DATEDIFF(DAY, c.updated_at, GETDATE()) AS so_ngay_khong_doi,
    COUNT(ci.id) AS so_mon
FROM carts c
LEFT JOIN cart_items ci ON ci.cart_id = c.id
WHERE c.updated_at < DATEADD(DAY, -30, GETDATE())
GROUP BY c.id, c.user_id, c.created_at, c.updated_at
ORDER BY c.updated_at;
```

Hiện hệ thống **không** tự dọn giỏ. Câu này giúp tìm giỏ cần xoá thủ công.

### 6.7 Kiểm tra tính nhất quán lưu trữ

```sql
SELECT id, name, status, archived_at
FROM products
WHERE (status = 'ARCHIVED' AND archived_at IS NULL)
   OR (status <> 'ARCHIVED' AND archived_at IS NOT NULL);
```

Kết quả rỗng = ràng buộc `CHECK` đang hoạt động đúng.

## 7. Index — cần biết để không tạo thừa

### 7.1 Index đang có theo mục đích

| Mục đích truy vấn | Index phục vụ |
|---|---|
| Tìm sản phẩm theo đường dẫn | `UX_products_slug` |
| Lọc sản phẩm theo danh mục / thương hiệu | `IX_products_category_status`, `IX_products_brand_status` |
| Dựng cây danh mục | `IX_categories_parent_active_sort` |
| Lọc sản phẩm theo khoảng giá | `IX_product_variants_pricing` |
| Danh sách biến thể theo thứ tự | `IX_product_variants_product_status_sort` |
| Tra cứu tồn kho theo biến thể | `UX_inventory_items_variant` |
| Cảnh báo tồn kho thấp | `IX_inventory_items_stock_levels` |
| Lọc đơn hàng trong quản trị | `IX_orders_status` |
| Lịch sử đơn của khách | `IX_orders_user_id` |
| Đăng nhập | `UX_user_accounts_email` |

### 7.2 Chỗ **chưa** có index phù hợp

| Truy vấn | Vấn đề |
|---|---|
| Danh sách sản phẩm, lọc theo trạng thái rồi sắp theo ngày tạo giảm dần | Không có index nào bắt đầu bằng `status` |
| Tra cứu 1 danh mục theo đường dẫn trước khi kiểm tra cây cha | Chỉ có index duy nhất theo `slug` |
| Kiểm tra giỏ theo tài khoản | `carts.user_id` không có index duy nhất |

**Khuyến nghị (chưa thực hiện):** thêm index `(status, created_at)` cho `products` khi
số lượng sản phẩm vượt vài nghìn. Nhưng **nên đo trước** bằng câu lệnh `EXPLAIN` trên dữ liệu thật.

## 8. An toàn dữ liệu

### 8.1 Phân tách tài khoản SQL

| Tài khoản | Dùng để | Quyền |
|---|---|---|
| `homestore_app` | Ứng dụng chạy hằng ngày | Chỉ đọc/ghi dữ liệu. **Không** có quyền đổi cấu trúc bảng |
| `homestore_migrator` | Chạy migration | Được đổi cấu trúc bảng. **Không** có quyền toàn quyền |

**Vì sao tách?** Nếu ứng dụng bị xâm nhập, kẻ tấn công chỉ gây được thiệt hại với **dữ liệu**,
không thể xoá sạch bảng. Việc đổi cấu trúc cần một tài khoản riêng chỉ được dùng khi triển khai.

### 8.2 Mật khẩu

Đặt trong `infrastructure/.env` (file này **không** được commit):

```text
MSSQL_SA_PASSWORD          mật khẩu tài khoản sa
DB_PASSWORD                mật khẩu homestore_app
MIGRATION_DB_PASSWORD      mật khẩu homestore_migrator
```

Yêu cầu: **tối thiểu 16 ký tự**, có chữ hoa + chữ thường + số.
Charset cho phép: `A-Z a-z 0-9 ! # % * + , - . : = ? @ ^ _`

### 8.3 `trustServerCertificate=true`

Cấu hình kết nối hiện tại:

```text
encrypt=true;trustServerCertificate=true
```

Phần `encrypt=true` là tốt (mã hoá đường truyền). Nhưng `trustServerCertificate=true` nghĩa là
**không kiểm tra chứng thư máy chủ** — chấp nhận mọi chứng thư.

Chấp nhận được khi phát triển trên máy. **Phải bật lại kiểm tra chứng thư khi triển khai thật**,
nếu không thì kết nối có thể bị chặn giả mạo.

### 8.4 Sao lưu

**Hiện tại KHÔNG có cấu hình sao lưu nào.**

Dữ liệu nằm trong một khối lưu trữ Docker có tên `homestore_sqlserver_data`.
Xoá khối lưu trữ đó = mất toàn bộ dữ liệu.

```powershell
# ⚠️ KHÔNG chạy lệnh này trừ khi cố ý xoá sạch
docker compose down -v
```

Nên thiết lập sao lưu định kỳ trước khi dùng thật.

## 9. Những gì chưa có

| Hạng mục | Trạng thái |
|---|---|
| Bảng ghi nhật kho (ai nhập/xuất lúc mấy giờ) | ❌ Không có. Chỉ thấy tồn kho hiện tại, không thể truy vết |
| Bảng lịch sử thay đổi trạng thái đơn | ❌ Không có. Chỉ thấy trạng thái hiện tại |
| Bảng ghi nhận đăng nhập / thất bại | ❌ Không có |
| Cột "chi nhánh" / "chủ cửa hàng" | ❌ Không có — mô hình một cửa hàng |
| Cột "đơn vị tiền tệ" ở cấp cửa hàng | ❌ Không có — mỗi đơn tự lưu tiền tệ riêng |
| Mã giảm giá / mã khuyến mãi | ❌ Không có |
| Phiếu thu/chi | ❌ Không có — hệ thống không quản lý dòng tiền thực tế |
| Đơn vị vận chuyển, vận đơn | ❌ Không có |
| Bảng đánh giá sản phẩm | ❌ Không có (đúng với định vị: không phải marketplace) |
| Dữ liệu mẫu | ❌ Không có |
