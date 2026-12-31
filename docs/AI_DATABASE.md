# AI_DATABASE

> Đặc tả schema kèm `file:line`. Giải thích cho người đọc: [`DATABASE.md`](DATABASE.md).

## 1. Engine & connection

| Thuộc tính | Giá trị | Evidence |
|---|---|---|
| Engine | **Microsoft SQL Server 2022** | `infrastructure/docker-compose.yml:3` `mcr.microsoft.com/mssql/server:2022-latest` |
| Driver | `com.microsoft.sqlserver:mssql-jdbc` **13.4.0.jre11** | `pom.xml:69-72`; version từ m2 repo cache |
| Port | `1433` | `docker-compose.yml:8` |
| Database | `HomeStoreDb` | `application.yaml:12`, `.env.example:6` |
| Schema | `dbo` | Mọi `CREATE TABLE dbo.*` |
| Tên container | `homestore-sqlserver` | `docker-compose.yml:6` |
| Named volume | `homestore_sqlserver_data` → `/var/opt/mssql` | `docker-compose.yml:16-17,21` |

> **Chỉ có 1 profile duy nhất.** `application.yaml` là file config duy nhất trong
> `src/main/resources`. Không có `application-dev.yaml`, `application-prod.yaml`, `application-test.yaml`.
> `docs/backend-architecture.md:71` nói "Intended environments: local, test, production" — **chưa hiện thực**.

### 1.1 JDBC URL mặc định

```yaml
# application.yaml:12
url: ${DB_URL:jdbc:sqlserver://localhost:1433;databaseName=HomeStoreDb;encrypt=true;trustServerCertificate=true}
```

`trustServerCertificate=true` ⇒ không kiểm tra chứng thư server. Chấp nhận được cho dev,
**phải xem lại khi deploy production**.

## 2. Schema hiện tại

### Bổ sung V47

- `shop_settings.footer_settings` lưu JSON cấu hình công khai của chân trang. Giá trị null dùng giao diện mặc định, và lần lưu từ client cũ không có trường `footer` giữ nguyên cấu hình. Nguồn `V47__add_shop_footer_settings.sql`.

### Bổ sung V46

- `staff_security_mail` hỗ trợ `ORDER_RECEIVED` cho thư khách khi checkout web. Ràng buộc yêu cầu mã đơn và ID đơn, không gắn tài khoản nhân viên. Index duy nhất theo đơn, loại sự kiện và tài khoản giữ thư khách tách khỏi thư báo shop. Nguồn `V46__add_customer_order_receipt.sql`.

### Bổ sung V45

- `staff_security_mail.user_id` chỉ có thể để trống với sự kiện `ORDER_PLACED` gửi về hộp thư SMTP. Index duy nhất theo đơn và người nhận vẫn đảm bảo tối đa một thư theo chế độ này cho mỗi đơn. Các thư bảo mật tiếp tục tham chiếu tài khoản quản trị hoặc nhân viên. Nguồn `V45__allow_order_notice_to_smtp_mailbox.sql`.

### Bổ sung V44

- `staff_security_mail` dùng lại cho thư thử và thư đơn web, có số đơn và FK đơn. Index lọc theo đơn và người nhận đảm bảo một mục thư cho mỗi cặp, cùng thời điểm quá trình checkout tạo mới. Thêm index cho đơn web chờ nhận và lượt xem bài theo ngày. Nguồn `V44__add_order_alerts_and_article_rank_index.sql`.

### Bổ sung V43

- `staff_security_email` giữ email đã xác minh và mốc xác minh theo tài khoản. `staff_security_mail` giữ bản chụp người nhận, sự kiện và trạng thái gửi. Index duy nhất theo lượt đặt lại và sự kiện giữ một mục thư cho mỗi mốc. Trigger trên `staff_mfa_reset` lấy hai mốc của quy trình hiện có. Nguồn `V43__add_staff_security_email.sql:1`.

### Bổ sung V42

- `dbo.staff_mfa_reset` lưu từng lượt đã xác minh, giá trị băm mã cấp, phiên bản thông tin xác thực, các mốc UTC và nguồn phê duyệt. Khoá ngoại giữ tài khoản tham chiếu để tra nhật ký. Index theo tài khoản và ID hỗ trợ lịch sử gần nhất. Nguồn `V42__add_verified_staff_mfa_recovery.sql:1`.

### Bổ sung V39

- `articles.is_hidden` mặc định 0, độc lập với `published_on`.
- `shop_policies` có một dòng mỗi loại `SHIPPING` và `RETURNS`. `draft_body` và `published_body` độc lập. `published_body` rỗng theo nghĩa SQL NULL khi chưa công bố hoặc đã ẩn. Nguồn `V39__add_shop_policies_and_article_visibility.sql`.

### Bổ sung V38

- `dbo.order_failed_deliveries` có một hàng mỗi đơn, ghi mốc báo giao thất bại, hàng về và chốt kiểm. Mỗi mốc lưu người thao tác. Ràng buộc yêu cầu ghi nhận hàng về trước khi chốt kiểm. Nguồn `V38__record_failed_delivery_inspections.sql:1`.
- `dbo.order_failed_delivery_items` lưu số còn bán được và số hỏng theo dòng đơn. Số còn thiếu lấy từ số đã gửi trên `order_items`. Nguồn `V38__record_failed_delivery_inspections.sql:20`.

### Mốc V26

**29 bảng**, tất cả trong `dbo`. Tổng: **34 FK**, **36 `CREATE INDEX`**, đếm trong `HomeStoreDb` sau V26 ngày 2026-12-26.

| # | Bảng | Migration | Nhóm nghiệp vụ | Dòng SQL |
|---|---|---|---|---|
| 1 | `categories` | V2 | Taxonomy | `V2:1-19` |
| 2 | `brands` | V3 | Taxonomy | `V3:1-17` |
| 3 | `attributes` | V4 | Thuộc tính | `V4:1-14` |
| 4 | `attribute_values` | V4 | Thuộc tính | `V4:18-32` |
| 5 | `products` | V5 | Catalog core | `V5:1-36` |
| 6 | `product_attributes` | V6 | Gán thuộc tính | `V6:1-13` |
| 7 | `product_attribute_values` | V6 | Gán thuộc tính | `V6:17-29` |
| 8 | `user_accounts` | V7 | Identity | `V7:1-13` |
| 9 | `product_variants` | V8 + V9 | Catalog core | `V8:1-22`, `V9:1-11` |
| 10 | `variant_attribute_values` | V8 | Gán thuộc tính | `V8:28-41` |
| 11 | `inventory_items` | V10 | Inventory | `V10:1-20` |
| 12 | `product_media` | V11 | Catalog core | `V11:1-18` |
| 13 | `carts` | V12 | Cart | `V12:1-12` |
| 14 | `cart_items` | V12 | Cart | `V12:18-32` |
| 15 | `orders` | V13 | Order | `V13:1-30` |
| 16 | `order_items` | V13 | Order | `V13:37-59` |
| 17 | `banners` | V17 | Nội dung | `V17:1-18` |
| 18 | `articles` | V18 | Nội dung | `V18:1-13` |
| 19 | `article_tags` | V18 | Nội dung | `V18:19-26` |
| 20 | `shop_settings` | V20 | Shop | `V20:2-19` |
| 21 | `promotions` | V21 | Giảm giá | `V21:1-11` |
| 22 | `promotion_prices` | V21 | Giảm giá | `V21:18-27` |
| 23 | `category_attributes` | V22 | Danh mục | `V22:2-11` |
| 24 | `product_views` | V24 | Nội dung | `V24` |
| 25 | `home_sections` | V24 | Nội dung | `V24` |
| 26 | `home_groups` | V24 | Nội dung | `V24` |
| 27 | `article_views` | V25 | Nội dung | `V25` |
| 28 | `staff_parts` | V26 | Identity | `V26` |
| 29 | `shop_changes` | V26 | Shop | `V26` |

> `V9__add_variant_pricing.sql` dùng `ALTER TABLE ADD` chứ không tạo bảng mới.

## 3. Bảng chi tiết

### 3.1 `categories` — V2

| Cột | Kiểu | Null | Ghi chú |
|---|---|---|---|
| `id` | `BIGINT IDENTITY(1,1)` | NO | PK |
| `parent_id` | `BIGINT` | YES | FK tự tham chiếu |
| `name` | `NVARCHAR(120)` | NO | |
| `slug` | `VARCHAR(160)` | NO | `UX_categories_slug` |
| `description` | `NVARCHAR(1000)` | YES | |
| `image_url` | `NVARCHAR(500)` | YES | |
| `sort_order` | `INT` | NO | default 0, CHECK ≥ 0 |
| `is_active` | `BIT` | NO | default 1 |
| `seo_title` | `NVARCHAR(160)` | YES | |
| `seo_description` | `NVARCHAR(320)` | YES | |
| `created_at` / `updated_at` | `DATETIME2(3)` | NO | default `SYSUTCDATETIME()` |
| `archived_at` | — | — | **KHÔNG có** (khác `products`) |
| `banner_url`, `banner_phone_url` | `NVARCHAR(500)` | YES | V23; banner của khối nhóm hàng ở trang chủ, đi thành cặp |

Constraint: `PK_categories`, `FK_categories_parent` (NO ACTION), `CK_categories_not_self_parent`,
`CK_categories_sort_order_nonnegative`.

**Quan sát:** chỉ chặn self-parent ở DB. Chặn **chu trình gián tiếp** (A→B→C→A) chỉ ở tầng ứng dụng
(`CategoryService.validateNoCycle()` `:231-254`). Nếu có đường ghi ngoài service ⇒ DB cho phép chu trình.

### 3.2 `brands` — V3

Khác `categories`: **không** có `parent_id`, **không** có `archived_at`, thêm `logo_url`, `website_url`.
Unique: `UX_brands_name`, `UX_brands_slug` (V3:19-20, tạo bằng `CREATE UNIQUE INDEX` không phải CONSTRAINT).

### 3.3 `attributes` / `attribute_values` — V4

`attribute_values` có 2 unique **scope trong attribute**:
`UX_attribute_values_attribute_value (attribute_id, value)` và
`UX_attribute_values_attribute_slug (attribute_id, slug)` (V4:29-30).

⇒ Giá trị "Black" có thể tồn tại dưới cả "Color" và "Finish". Đúng như `docs/catalog-attributes.md:17-18`.

### 3.4 `products` — V5

| Cột | Kiểu | Null | Ghi chú |
|---|---|---|---|
| `id` | `BIGINT IDENTITY` | NO | PK |
| `category_id` | `BIGINT` | **NO** | FK bắt buộc |
| `brand_id` | `BIGINT` | YES | FK tuỳ chọn |
| `name` | `NVARCHAR(200)` | NO | **KHÔNG unique** |
| `slug` | `VARCHAR(220)` | NO | `UX_products_slug` |
| `status` | `VARCHAR(20)` | NO | CHECK 4 giá trị, default `DRAFT` |
| `description` | `NVARCHAR(MAX)` | YES | Không sanitize HTML |
| `created_at`/`updated_at`/`archived_at` | `DATETIME2(3)` | | |

Constraint đáng chú ý — **archive consistency** (`V5:32-35`):

```sql
CONSTRAINT CK_products_archive_consistency CHECK (
    (status = 'ARCHIVED' AND archived_at IS NOT NULL) OR
    (status <> 'ARCHIVED' AND archived_at IS NULL)
)
```

⇒ DB **tự** bảo đảm invariant mà `Product.archive()` (`Product.java:89-95`) cũng đảm bảo.
Kiểm tra 2 tầng — tốt.

**Không có `price`, `sku`, `stock`** trên `products` — thuộc `product_variants`. Đúng `docs/catalog-product-core.md:13`.

### 3.5 `user_accounts` — V7

| Cột | Kiểu | Ghi chú |
|---|---|---|
| `email` | `NVARCHAR(320)` | `UX_user_accounts_email` — **case-sensitive** (SQL Server collation mặc định CI ⇒ thực tế CI) |
| `password_hash` | `VARCHAR(255)` | bcrypt + `{id}` prefix từ Delegating encoder |
| `role` | `VARCHAR(20)` | CHECK `('CUSTOMER','ADMIN')`, default `CUSTOMER` |
| `is_active` | `BIT` | default 1 |

**Quan sát:** không có cột `password_changed_at`, không có `failed_login_count`, không có
`locked_until` ⇒ không có cơ chế lockout account (liên quan S4).

### 3.6 `product_variants` — V8 + V9

Cột giá **thêm bằng `ALTER TABLE`** ở V9 (`V9:1-5`):

```sql
ALTER TABLE dbo.product_variants
ADD price DECIMAL(19,2) NOT NULL CONSTRAINT DF_product_variants_price DEFAULT 0,
    compare_at_price DECIMAL(19,2) NULL,
    cost_price DECIMAL(19,2) NULL,
    currency VARCHAR(3) NOT NULL CONSTRAINT DF_product_variants_currency DEFAULT 'VND';
```

Constraint giá (`V9:9-11`):

```sql
CK_product_variants_price_nonnegative        CHECK (price >= 0)
CK_product_variants_compare_at_price_check   CHECK (compare_at_price IS NULL OR compare_at_price >= price)
CK_product_variants_cost_price_nonnegative   CHECK (cost_price IS NULL OR cost_price >= 0)
```

⇒ DB enforce giá không âm và `compareAtPrice >= price`. Tầng ứng dụng check lại ở
`ProductVariantService.validatePricing()` `:184-201`. Kiểm tra 2 tầng — tốt.

**Cũng có** `CK_product_variants_archive_consistency` (`V8:17-20`) — cùng pattern với `products`.

### 3.7 `inventory_items` — V10

| Cột | Kiểu | Ghi chú |
|---|---|---|
| `variant_id` | `BIGINT` | `UX_inventory_items_variant` — **1:1 với variant** |
| `sku` | `VARCHAR(80)` | `UX_inventory_items_sku` — **duplicate** SKU ở 2 bảng |
| `quantity_on_hand` | `INT` | CHECK ≥ 0 |
| `reserved_quantity` | `INT` | CHECK ≥ 0 |
| `low_stock_threshold` | `INT` | default 5, CHECK ≥ 0 |
| `allow_backorder` | `BIT` | default 0 |

Constraint chéo (`V10:18`):

```sql
CK_inventory_items_reserved_not_exceed_on_hand CHECK (reserved_quantity <= quantity_on_hand OR allow_backorder = 1)
```

**Quan sát:** **không có `@Version`** ⇒ không optimistic lock ⇒ lost update khi trừ kho đồng thời.
Đồng thời `SKU` lưu ở **3 bảng** (`product_variants.sku`, `inventory_items.sku`, `order_items.sku`)
và **2 bảng** có UNIQUE riêng ⇒ không có cơ chế đồng bộ. `InventoryService.getOrCreateInventoryItem()`
(`:84-96`) copy `variant.getSku()` 1 lần rồi không cập nhật. Nếu admin đổi SKU của variant ⇒
`inventory_items.sku` **stale**.

**Trạng thái: OBSERVED** — cần test để reproduce hoàn toàn.

### 3.8 `product_media` — V11

`url NVARCHAR(1000)` — **không validate scheme** (`ProductMediaService.addMedia()` `:49` chỉ `.trim()`).
`variant_id` nullable ⇒ media thuộc product hoặc thuộc variant.
`is_primary BIT` — **không có UNIQUE partial index** ⇒ về lý thuyết nhiều primary cùng lúc.
Code chặn bằng `unsetExistingPrimaries()` (`ProductMediaService.java:135-141`) ở tầng ứng dụng.

**Trạng thái: OBSERVED gap** — invariant chỉ ở tầng ứng dụng, DB không chặn.

### 3.9 `carts` / `cart_items` — V12

| Điểm | Chi tiết | Evidence |
|---|---|---|
| `user_id` nullable | Guest cart có `user_id = NULL` | `V12:3` |
| `FK_carts_user` | **`ON DELETE SET NULL`** | `V12:10` — xoá user không xoá cart |
| `UX_carts_session_token` | UNIQUE | `V12:11` |
| **`carts.user_id` KHÔNG unique** | chỉ có `IX_carts_user_id` (non-unique) | `V12:15` |

**Quan sát quan trọng:** `CartRepository.findByUserId()` (`CartRepository.java:10`) trả `Optional<Cart>`.
Nếu một user có 2 cart cùng `user_id`, Spring Data sẽ **throw `IncorrectResultSizeDataAccessException`**.
Kịch bản: `getOrCreateCartEntity()` (`:67-94`) khi user login mà có cả cart theo user lẫn cart theo
session token — nó ưu tiên cart theo user (`:69-72`) nên không tạo cart mới. Nhưng nếu request
đồng thời 2 lần (race) cùng session token mới ⇒ có thể tạo 2 cart. DB **không** chặn.

**Trạng thái: SUSPECTED** — cần concurrency test.

`cart_items`: `FK_cart_items_cart` **CASCADE** (`V12:28`) — xoá cart ⇒ xoá items.
`UX_cart_items_cart_variant` UNIQUE (cart_id, variant_id) ⇒ 1 dòng/variant/cart.
`CHECK (quantity > 0)` — nhưng `CartService.updateItem()` (`:149-155`) xoá dòng khi `quantity <= 0`
thay vì set 0 ⇒ không vi phạm CHECK.

### 3.10 `orders` / `order_items` — V13, V14

| Cột | Ghi chú |
|---|---|
| `customer_email`, `shipping_district` | Nullable từ V14 |
| `checkout_key VARCHAR(64)` | V14, `UX_orders_checkout_key` chỉ tính dòng khác NULL ⇒ chống gửi trùng |
| `shipping_fee_confirmed BIT` | V14, 0 = shop chưa báo phí |
| `order_number VARCHAR(32)` | `UX_orders_order_number` |
| `user_id` nullable | Guest checkout không cần login |
| `FK_orders_user` | **`ON DELETE SET NULL`** — xoá user giữ đơn hàng |
| `subtotal/shipping_fee/discount_amount/total_amount` | `DECIMAL(19,2)`, CHECK ≥ 0 |
| `payment_method` | **KHÔNG có CHECK** — xem mục 5 |
| `payment_status` | **KHÔNG có CHECK** |
| `order_status` | **KHÔNG có CHECK** |

`order_items` **snapshot** dữ liệu tại thời điểm đặt hàng: `product_name`, `product_slug`,
`variant_title`, `sku`, `thumbnail_url`, `unit_price`, `line_total`, `attributes_json NVARCHAR(MAX)`
(`V13:39-50`). Đúng thiết kế — đơn hàng không đổi khi sản phẩm đổi.

`FK_order_items_order` **CASCADE** (`V13:54`). Nhưng **không** có endpoint xoá order ⇒ cascade chưa dùng.

## 4. Phân tách credential

Quyết định kiến trúc có chủ đích — **2 tài khoản DB riêng**:

| Tài khoản | Mục đích | Dùng cho | Quyền | Evidence |
|---|---|---|---|---|
| `homestore_app` | Runtime DML | `spring.datasource` | KHÔNG `db_ddladmin`, KHÔNG `db_owner` | `application.yaml:13`, `docs/database-migrations.md:10-12` |
| `homestore_migrator` | DDL | `spring.flyway` | KHÔNG `db_owner`, KHÔNG `sysadmin` | `application.yaml:19`, `docs/database-migrations.md:14-17` |

```yaml
# application.yaml:16-24
flyway:
  enabled: true
  url: ${MIGRATION_DB_URL:${DB_URL:...}}   # fallback về DB_URL nếu không set
  user: ${MIGRATION_DB_USERNAME}            # KHÔNG có default → bắt buộc
  password: ${MIGRATION_DB_PASSWORD}
  locations: classpath:db/migration
  baseline-on-migrate: false
  clean-disabled: true
  validate-migration-naming: true
```

**Quan sát:** `MIGRATION_DB_USERNAME`/`PASSWORD` **không có giá trị mặc định** (khác `DB_USERNAME` có
default `homestore_app`). ⇒ **App không khởi động được nếu thiếu 2 biến này.** Đây là hành vi
an toàn (fail-fast), nhưng phải biết khi debug.

Bootstrap script: `infrastructure/bootstrap.ps1` kiểm tra policy mật khẩu ≥16 ký tự, chờ SQL Server
sẵn sàng tối đa 120s, truyền secret qua env var (không argv). Chi tiết: `infrastructure/BOOTSTRAP.md:17-29`.

## 5. Constraint thiếu — DB nhận giá trị lạ

### 5.1 Enum không có CHECK constraint

| Cột | Enum trong Java | CHECK trong SQL? |
|---|---|---|
| `products.status` | `ProductStatus` (4 giá trị) | **CÓ** `CK_products_status` `V5:28-30` |
| `product_variants.status` | `VariantStatus` (4 giá trị) | **CÓ** `CK_product_variants_status` `V8:16` |
| `product_media.media_type` | `MediaType` (2 giá trị) | **CÓ** `CK_product_media_media_type` `V11:16` |
| `user_accounts.role` | `UserRole` (2 giá trị) | **CÓ** `CK_user_accounts_role` `V7:12` |
| **`orders.order_status`** | `OrderStatus` (**6** giá trị) | **KHÔNG** ❌ |
| **`orders.payment_status`** | `PaymentStatus` (**4** giá trị) | **KHÔNG** ❌ |
| **`orders.payment_method`** | `PaymentMethod` (**4** giá trị) | **KHÔNG** ❌ |

⇒ 3 cột ở `orders` nhận **bất kỳ chuỗi nào** ≤ 30 ký tự từ DB. Hiện tại chỉ JPA ghi vào nên
`@Enumerated(EnumType.STRING)` giữ được. Nhưng DML tay / script / bug sẽ phá vỡ dữ liệu.

**Trạng thái: CONFIRMED gap** — sửa bằng migration `V14`.

### 5.2 Constraint ORM không phải constraint DB

Các cột khai `unique = true` trong entity:

| Entity | Cột | `unique = true` | UNIQUE thật trong SQL? |
|---|---|---|---|
| `Product` | `slug` | `Product.java:31` | **CÓ** `UX_products_slug` |
| `Category` | `slug` | `Category.java:21` | **CÓ** `UX_categories_slug` |
| `Brand` | `name`, `slug` | `Brand.java:15,18` | **CÓ** `UX_brands_name`, `UX_brands_slug` |
| `Attribute` | `name`, `slug` | `Attribute.java:15,18` | **CÓ** |
| `UserAccount` | `email` | `UserAccount.java:28` | **CÓ** |
| `ProductVariant` | `sku` | `ProductVariant.java:26` | **CÓ** `UX_product_variants_sku` |
| `InventoryItem` | `variantId`, `sku` | `InventoryItem.java:21,24` | **CÓ** |
| `Cart` | `sessionToken` | `Cart.java:23` | **CÓ** |
| `Order` | `orderNumber` | `Order.java:23` | **CÓ** |

⇒ Tất cả đều **có** UNIQUE thật. Đây là trường hợp tốt — ORM và SQL khớp.
**Lưu ý:** `unique = true` trong `@Column` **không tạo** constraint khi `ddl-auto: none`.
Các annotation đó ở đây chỉ mang tính tài liệu; **SQL là nguồn sự thật**.

### 5.3 Cột nullable trong entity khớp SQL

| Entity | `@Column(nullable = false)` | SQL NOT NULL? |
|---|---|---|
| `Product.categoryId` | `Product.java:22` | **CÓ** `V5:3` |
| `Product.brandId` | không | nullable `V5:4` |
| `Order.userId` | không | nullable `V13:4` |
| `Cart.userId` | không | nullable `V12:3` |

⇒ Khớp. Nhưng lưu ý: Hibernate với `ddl-auto: none` **không** validate. Constraint thật nằm ở SQL.

## 6. Index inventory — 26 index

| Migration | Index | Cột | Loại | Mục đích |
|---|---|---|---|---|
| V2 | `UX_categories_slug` | `slug` | UNIQUE | Lookup theo slug |
| V2 | `IX_categories_parent_active_sort` | `parent_id, is_active, sort_order, name` | | Cây category |
| V3 | `UX_brands_name` | `name` | UNIQUE | |
| V3 | `UX_brands_slug` | `slug` | UNIQUE | |
| V3 | `IX_brands_active_sort` | `is_active, sort_order, name` | | Sort public |
| V4 | `IX_attributes_active_sort` | `is_active, sort_order, name` | | |
| V4 | `IX_attribute_values_attribute_active_sort` | `attribute_id, is_active, sort_order, value` | | |
| V5 | `IX_products_category_status` | `category_id, status` | | Filter catalog |
| V5 | `IX_products_brand_status` | `brand_id, status` | | Filter theo brand |
| V6 | `IX_product_attributes_product_sort` | `product_id, sort_order, attribute_id` | | |
| V6 | `IX_product_attribute_values_assignment_sort` | `product_attribute_id, sort_order, attribute_value_id` | | |
| V7 | `UX_user_accounts_email` | `email` | UNIQUE | Login |
| V7 | `IX_user_accounts_role_active` | `role, is_active, id` | | |
| V8 | `IX_product_variants_product_status_sort` | `product_id, status, sort_order` | | |
| V8 | `IX_variant_attribute_values_variant` | `variant_id` | | |
| V9 | `IX_product_variants_pricing` | `product_id, price, status` | | Lọc giá |
| V10 | `IX_inventory_items_variant_sku` | `variant_id, sku` | | |
| V10 | `IX_inventory_items_stock_levels` | `quantity_on_hand, reserved_quantity, low_stock_threshold` | | Low stock |
| V11 | `IX_product_media_product_sort` | `product_id, is_primary, sort_order` | | |
| V11 | `IX_product_media_variant` | `variant_id` | | |
| V12 | `IX_carts_user_id` | `user_id` | | |
| V12 | `IX_cart_items_cart` | `cart_id` | | |
| V13 | `IX_orders_user_id` | `user_id` | | |
| V13 | `IX_orders_status` | `order_status, payment_status, created_at` | | Filter admin |
| V13 | `IX_order_items_order` | `order_id` | | |
| V15 | `IX_order_items_product` | `product_id` INCLUDE `order_id, quantity` | | Bán chạy, món hay mua cùng |

V17: `IX_banners_starts_on` (`starts_on DESC, id DESC`). `category_id` là `ON DELETE SET NULL` (xóa danh mục thì banner mở tất cả các món); CHECK chỉ cho một trong hai `category_id`, `product_id`, và `ends_on >= starts_on`.

V18: `IX_articles_published_on` (`published_on DESC, id DESC`), `IX_article_tags_name` (`name, article_id`). `article_tags` xóa theo bài (`ON DELETE CASCADE`); `slug` là duy nhất.

V19 không thêm index: thêm `articles.topic` (`DF_articles_topic` = `TIPS`, `CK_articles_topic`: `TIPS`, `NEW_GOODS`, `OFFERS`, `SHOP_NEWS`).

V20: `shop_settings` có đúng một dòng (`CK_shop_settings_one_row`: `id = 1`). Mọi cột thông tin đều nullable; NULL = chủ shop chưa cho hiện.

V26: `IX_shop_changes_kind` (`kind, id`) cho nhật ký lọc theo loại; `IX_orders_customer_phone` (`customer_phone, created_at`) cho danh sách người mua. `staff_parts` khóa chính `(user_id, part)`, CHECK 8 giá trị khớp enum `StaffPart`, `ON DELETE CASCADE`. `shop_changes.kind` có CHECK khớp `ShopChangeKind`; `actor_id` có FK, `actor_name` chép lại lúc ghi. `user_accounts` thêm `must_change_password`, `credentials_version`, và `role` nhận thêm `STAFF`.

V25 không thêm index: `article_views` khóa chính `(article_id, viewed_on)`, giống `product_views`, xóa theo bài (`ON DELETE CASCADE`).

V24: `IX_product_views_day` (`viewed_on` INCLUDE `views`). `product_views` khóa chính `(product_id, viewed_on)`, mỗi món mỗi ngày một dòng, chỉ có số lượt, không lưu ai xem. `home_sections` đúng 7 dòng khớp enum `HomeSection`. `home_groups` chỉ có dòng cho nhóm được ghim (`pinned_position`) hoặc không làm khối (NULL); nhóm không có dòng là web tự xếp. Hai bảng có FK đều `ON DELETE CASCADE`. Thêm `banners.place` (`MAIN`, `SIDE`) và `shop_settings.best_seller_minimum` (CHECK 3–10, mặc định 5).

V23 không thêm bảng hay index: thêm `categories.banner_url`, `categories.banner_phone_url`, `shop_settings.messenger_url`.

V22: `IX_category_attributes_attribute` (`attribute_id`). `category_attributes` khóa chính `(category_id, attribute_id)`, xóa theo danh mục và theo thuộc tính (`ON DELETE CASCADE`); chỉ là danh sách thông số nên hỏi khi đăng món, không phải thông số của món. Thêm `shop_settings.promises` (mỗi dòng một điều shop cam kết, NULL = ẩn).

V21: `IX_promotions_dates` (`ends_on, starts_on`), `IX_promotion_prices_variant` (`variant_id` INCLUDE `price`). `promotion_prices` khóa chính `(promotion_id, variant_id)`, xóa theo đợt và theo variant (`ON DELETE CASCADE`), CHECK `price > 0`. Thêm `banners.opens_discounts`, CHECK không đi cùng `category_id` hay `product_id`.

V16 không thêm index: thêm 4 cột INT nullable vào `products` (`weight_grams`, `length_cm`, `width_cm`, `height_cm`), mỗi cột có CHECK > 0. NULL = chưa cân đo.

**Quan sát hiệu năng:**

| Query | Index hỗ trợ | Đánh giá |
|---|---|---|
| `findAllByStatus(status, pageable)` | `IX_products_category_status` / `IX_products_brand_status` — **không có index đầu `status`** | ⚠️ thiếu index `(status, created_at)` |
| `findLowStockItems()` | `IX_inventory_items_stock_levels` | ✅ |
| `findBySlugAndStatus(slug, status)` | `UX_products_slug` | ✅ |
| `getPublicCategoryTree()` — `findAll()` | Không | ⚠️ full scan mỗi request (`CategoryService.java:157`) |

`Product` không có index nào bắt đầu bằng `status`. Storefront list sắp theo `createdAt DESC`
(`PublicProductService.java:81`) ⇒ **sort file + filter** trên 1 trang 24 bản ghi.
Khi bảng lớn sẽ chậm. **SUSPECTED** — cần đo trên dữ liệu thật.

## 7. Convention bắt buộc

| Loại | Prefix | Ví dụ |
|---|---|---|
| Primary key | `PK_<table>` | `PK_products` |
| Foreign key | `FK_<table>_<ref>` | `FK_products_category` |
| Unique | `UX_<table>_<cols>` | `UX_products_slug` |
| Check | `CK_<table>_<rule>` | `CK_products_archive_consistency` |
| Index | `IX_<table>_<cols>` | `IX_products_category_status` |
| Default | `DF_<table>_<col>` | `DF_products_status` |

### 7.1 Bảng có `archived_at` — chỉ 2

| Bảng | Có `archived_at` | CHECK archive-consistency |
|---|---|---|
| `products` | **CÓ** `V5:14` | **CÓ** `V5:32-35` |
| `product_variants` | **CÓ** `V8:11` | **CÓ** `V8:17-20` |
| `categories`, `brands` | KHÔNG | — |
| `attributes`, `attribute_values` | KHÔNG | — |

⇒ **Không** có cơ chế soft-delete cho taxonomy. Xoá cứng, chỉ chặn bằng FK.
Đúng với `AttributeService.deleteAttribute()` (`:83-102`) và `CategoryService.deleteCategory()` (`:110-126`).

## 8. Seed data

**KHÔNG có seed data.**

| Kiểm tra | Kết quả |
|---|---|
| `data.sql` | Không tồn tại |
| `schema.sql` | Không tồn tại |
| File trong `db/migration/` chứa `INSERT` | **0** — tất cả 13 file là DDL hoặc `SELECT 1` |
| Seeder class | **1**: `AdminAccountInitializer` (`ApplicationRunner`) — tạo/cập nhật **user account**, không seed catalog |

`V1__initialize_migration_foundation.sql` chỉ chứa `SELECT 1 AS foundation_check;` — chứng minh
Flyway chạy được, **không** tạo bảng nghiệp vụ.

⇒ Toàn bộ dữ liệu catalog phải nhập tay qua `/admin`. Đây là **khoảng trống nghiệp vụ thật** —
không có đường tạo sẵn danh mục mẫu.

## 9. Quy tắc thêm migration

```text
1. Version kế tiếp = 27  (V1..V26 đã apply)
2. Tên:  V14__add_orders_status_check_constraint.sql     (snake_case, validate-migration-naming=true)
3. Mỗi batch DDL kết thúc bằng  GO
4. Đặt tên constraint theo convention mục 7
5. Cột enum MỚI → BẮT BUỘC kèm CHECK constraint
6. Không sửa/xoá file V<n> đã apply
7. Nếu sai → viết V<n+1> để sửa, KHÔNG sửa V<n>
8. Chạy trên DB thật để verify, không chỉ test-compile
9. Cập nhật bảng schema trong docs/DATABASE.md
```

### 9.1 Migration mẫu — thêm CHECK cho `orders`

```sql
-- V14__add_orders_status_check_constraints.sql
ALTER TABLE dbo.orders
ADD CONSTRAINT CK_orders_order_status CHECK (
    order_status IN ('PENDING','CONFIRMED','PROCESSING','SHIPPED','DELIVERED','CANCELLED')
),
    CONSTRAINT CK_orders_payment_status CHECK (
        payment_status IN ('PENDING','PAID','FAILED','REFUNDED')
    ),
    CONSTRAINT CK_orders_payment_method CHECK (
        payment_method IN ('COD','BANK_TRANSFER','VNPAY','MOMO')
    );
GO
```

**Chưa tạo** — đưa vào đây làm mẫu. Việc thực thi cần review của maintainer.

## 10. Thay đổi schema bị cấm

| # | Cấm | Lý do |
|---|---|---|
| 1 | Sửa file `V<n>__*.sql` đã apply | Flyway checksum mismatch → app không start |
| 2 | `DROP TABLE` bảng đang có dữ liệu | Mất dữ liệu, không rollback được |
| 3 | Đổi kiểu cột đang có dữ liệu | Cần chiến lược backfill |
| 4 | Đặt `ddl-auto` ≠ `none` | Hibernate đè schema |
| 5 | Bỏ `clean-disabled: true` | Cho phép xoá toàn bộ DB |
| 6 | Thêm `schema.sql` / `data.sql` song song Flyway | 2 nguồn sự thật schema |
| 7 | Bỏ constraint CHECK đang có | Mất invariant đã được test bảo vệ |
| 8 | Đổi tên constraint đã có | `ConstraintViolationDetector` so khớp theo **tên** |
| 9 | Dùng version ≤ 13 cho migration mới | Đã apply hết |

### 10.1 Vì sao #8 cấm — `ConstraintViolationDetector`

```java
// ConstraintViolationDetector.java:11-20
public static boolean isConstraintViolated(DataIntegrityViolationException ex, String constraintName) {
    Throwable current = ex;
    while (current != null) {
        if (current.getMessage() != null && current.getMessage().contains(constraintName)) {
            return true;
        }
        current = current.getCause();
    }
    return false;
}
```

So khớp bằng **`contains` trên message**, không dùng API constraint chuẩn của driver.
⇒ **Đổi tên constraint = đổi message = mất mapping → 409 biến thành 500.**

Danh sách tên constraint đang được tham chiếu trong code:

| Tên | Nơi tham chiếu |
|---|---|
| `UX_products_slug` | `ProductService.java:189` |
| `FK_products_category` | `ProductService.java:192`, `CategoryService.java:121` |
| `FK_products_brand` | `ProductService.java:195`, `BrandService.java:118` |
| `UX_categories_slug` | `CategoryService.java:59,103` |
| `UX_brands_name`, `UX_brands_slug` | `BrandService.java:194,197` |
| `UX_attributes_name`, `UX_attributes_slug` | `AttributeService.java:215,218` |
| `FK_attribute_values_attribute` | `AttributeService.java:94,229` |
| `FK_product_attributes_attribute` | `AttributeService.java:97` |
| `UX_attribute_values_attribute_value`, `UX_attribute_values_attribute_slug` | `AttributeService.java:232,235` |
| `FK_product_attribute_values_attribute_value` | `AttributeService.java:185` |
| `UX_product_attributes_product_attribute` | `ProductAttributeService.java:54` |
| `FK_product_attributes_product`, `FK_product_attributes_attribute` | `ProductAttributeService.java:57,60` |
| `UX_product_attribute_values_assignment_value` | `ProductAttributeService.java:128` |
| `FK_product_attribute_values_product_attribute` | `ProductAttributeService.java:131,106` |
| `FK_product_attribute_values_attribute_value` | `ProductAttributeService.java:134` |

**17 tên constraint.** Đổi bất kỳ tên nào ⇒ phải sửa code theo.

## 11. Yêu cầu production

| Hạng mục | Hiện trạng | Cần làm |
|---|---|---|
| `trustServerCertificate=true` | **Đang bật** (`application.yaml:12`) | **Tắt** + cấp cert tin cậy |
| Backup | **KHÔNG** có cấu hình | Thiết lập backup định kỳ |
| Audit log | **KHÔNG** có bảng audit | Cân nhắc nếu cần truy vết |
| Index cho `status` | Thiếu trên `products` | Đo rồi thêm |
| Optimistic lock | **KHÔNG** có `@Version` | Thêm cho `inventory_items` |
| Migration production | `docs/database-migrations.md:47` khuyến nghị chạy từ CI/CD, không phải từ app | Hiện app **tự chạy** Flyway lúc boot |

> **Quan sát kiến trúc:** tài liệu nói production nên để CI/CD chạy migration, không cho app tự chạy.
> Nhưng **không có** CI/CD nào (`docs/DEPLOYMENT.md` mục 1 xác nhận). Nên hiện tại mọi môi trường
> đều dựa vào app tự migrate lúc startup — cần `homestore_migrator` có quyền DDL ở production.
> **SUSPECTED RISK** cho production.
