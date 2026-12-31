# AI_DOMAIN_RULES

> **CHỈ business rule.** Không trộn coding instruction (xem `AI_RULES.md`) và không lặp đặc tả
> kỹ thuật (xem `AI_ARCHITECTURE.md`, `AI_DATABASE.md`).
> Giải thích "tại sao có quy tắc này" cho người nghiệp vụ: [`DOMAIN.md`](DOMAIN.md).

## 1. Actor và quyền nghiệp vụ

| Actor | Được làm |
|---|---|
| Khách vụ (không đăng nhập) | Xem catalog ACTIVE, thêm giỏ hàng (guest cart), checkout, tra cứu đơn bằng mã + SĐT |
| `CUSTOMER` | Tất cả trên + xem lịch sử đơn của mình, sửa profile, đổi mật khẩu |
| `ADMIN` | Quản lý catalog, tồn kho, trạng thái đơn, khóa/mở khách hàng |

Không có actor "STAFF" hay "seller". Xem `AI_SECURITY.md` mục 1.

## 2. Vòng đời Product

```mermaid
stateDiagram-v2
    [*] --> DRAFT: POST /admin/products
    DRAFT --> ACTIVE: PUT status=ACTIVE
    ACTIVE --> INACTIVE: PUT status=INACTIVE
    INACTIVE --> ACTIVE: PUT status=ACTIVE
    DRAFT --> INACTIVE: PUT status=INACTIVE
    DRAFT --> ARCHIVED: DELETE (archive)
    ACTIVE --> ARCHIVED: DELETE (archive)
    INACTIVE --> ARCHIVED: DELETE (archive)
    ARCHIVED --> [*]: trạng thái terminal
```

### 2.1 Quy tắc chuyển trạng thái

| # | Quy tắc | Evidence |
|---|---|---|
| P1 | Không tạo mới với `status = ARCHIVED` | `ProductService.java:40-42` → `InvalidRequestException` |
| P2 | Không chuyển sang `ARCHIVED` qua `PUT` | `ProductService.java:87-89` → `InvalidRequestException` |
| P3 | Muốn archive phải gọi `DELETE` | `AdminProductController.java:49-53` |
| P4 | Sản phẩm `ARCHIVED` **không sửa được** qua `PUT` | `ProductService.java:83-85` → `ResourceConflictException` (409) |
| P5 | Archive là **idempotent** — `DELETE` lần 2 giữ nguyên `archived_at` | `ProductService.java:129-131` guard, `Product.archive()` `:90` |
| P6 | **Không hỗ trợ** un-archive / khôi phục | `docs/catalog-product-core.md:28` |
| P7 | Sản phẩm `ARCHIVED` vẫn **giữ** `category_id`/`brand_id` ⇒ FK chặn xoá category/brand đó | `V5:20,24` `ON DELETE NO ACTION` |

### 2.2 Vì sao không hard delete

Đơn hàng tham chiếu `products.id` (`order_items.product_id`, `V13:56`). Xoá cứng sản phẩm sẽ phá
lịch sử đơn hàng. ⇒ Archive giữ dữ liệu cho `order_items` snapshot.

### 2.3 Sửa thuộc tính/variant/media của product ARCHIVED

| Loại | Hành vi | Evidence |
|---|---|---|
| Gán thuộc tính | `InvalidRequestException` (400) | `ProductService.getActiveProductOrThrow()` `:148-150` |
| Variant | `InvalidRequestException` (400) | `ProductVariantService.java:177-179` |
| Media | `InvalidRequestException` (400) | `ProductMediaService.java:122-124` |

**Lệch điểm quan sát được:** cùng một vi phạc nhưng **3 status khác nhau** (400 cho variant/media,
409 cho `PUT` product). `ProductService.getActiveProductOrThrow()` ném `ResourceConflictException` (409)
nhưng `ProductVariantService`/`ProductMediaService` ném `InvalidRequestException` (400).

**Trạng thái: OBSERVED inconsistency** — chưa chuẩn hoá.

### 2.4 Điều không đổi

| # | Quy tắc | Evidence |
|---|---|---|
| P8 | `name` **KHÔNG** unique — trùng tên hợp lệ | `V5:5` không có UNIQUE; `Product.java:28-29` |
| P9 | `slug` **unique toàn cục** | `UX_products_slug` `V5:26` |
| P10 | `category_id` bắt buộc, **không** bắt buộc là leaf | `V5:3`, `docs/catalog-product-core.md:7` |
| P11 | `brand_id` tuỳ chọn — sản phẩm không nhãn hiệu để `NULL`, **không** tạo bản ghi "No Brand" giả | `V5:4` nullable, `docs/catalog-product-core.md:8` |
| P12 | `Product Core` **không** chứa SKU/giá/tồn kho | `docs/catalog-product-core.md:13` |

## 3. Vòng đời ProductVariant

```mermaid
stateDiagram-v2
    [*] --> ACTIVE: POST (mặc định ACTIVE)
    [*] --> DRAFT: POST status=DRAFT
    [*] --> INACTIVE: POST status=INACTIVE
    DRAFT --> ACTIVE: PUT
    ACTIVE --> INACTIVE: PUT
    INACTIVE --> ACTIVE: PUT
    DRAFT --> ARCHIVED: DELETE
    ACTIVE --> ARCHIVED: DELETE
    INACTIVE --> ARCHIVED: DELETE
    ARCHIVED --> [*]: terminal
```

### 3.1 Quy tắc

| # | Quy tắc | Evidence |
|---|---|---|
| V1 | SKU unique toàn cục | `UX_product_variants_sku` `V8:15` |
| V2 | `price` bắt buộc, không âm | `ProductVariantService.validatePricing()` `:185-187` |
| V3 | `compareAtPrice` nếu có phải **≥ price** | `:193-195` |
| V4 | `costPrice` nếu có không được âm | `:198-200` |
| V5 | `currency` mặc định `VND` | `ProductVariant.java:85` |
| V6 | `sortOrder` mặc định 0, không âm | `ProductVariant.java:87`; `CK_product_variants_sort_order_nonnegative` `V8:21` |
| V7 | **Mặc định `ACTIVE` khi tạo** (khác `Product` mặc định `DRAFT`) | `ProductVariant.java:86` |
| V8 | Mỗi variant chỉ gán **1 giá trị cho mỗi product attribute** | `UX_variant_attribute_values_variant_attribute` `V8:40` |
| V9 | Giá trị gán phải thuộc đúng attribute của product đó | `ProductVariantService.validateAttributeAssignments()` `:203-222` |
| V10 | Không gán trùng `productAttributeId` trong 1 request | `:211-213` |
| V11 | `PUT` variant **xóa hết** attribute cũ rồi ghi lại | `ProductVariantService.java:115-116` |

### 3.2 Vì sao PUT xóa rồi ghi lại (V11)

`variantAttributeValueRepository.deleteAllByVariantId(variantId)` (`:115`) xóa toàn bộ, sau đó
`saveAttributeAssignments()` (`:116`) ghi lại từ payload.

**Hệ quả nghiệp vụ:** ID của `variant_attribute_values` thay đổi mỗi lần `PUT`.
`VariantAttributeAssignmentResponse` trả `id` cho client (`:118-120`) — client không được coi
`id` này là ổn định.

**Trạng thái: OBSERVED** — không có test khẳng định ID ổn định hay không.

### 3.3 Chỉ mua được khi ACTIVE

| Điều kiện | Nơi kiểm tra |
|---|---|
| Variant phải `ACTIVE` | `CartService.java:111-113` |
| **Product** của variant phải `ACTIVE` | `CartService.java:118-120` |
| Có đủ tồn kho (trừ khi `allowBackorder`) | `CartService.validateStockAvailability()` `:191-201` |

⇒ Sản phẩm `INACTIVE` làm variant `ACTIVE` cũng không mua được. Đúng nghiệp vụ.

## 4. Vòng đời Inventory

`InventoryStatus` **không lưu trong DB** — tính toán từ số liệu (`InventoryItem.getStatus()` `:63-72`):

```text
available = quantity_on_hand - reserved_quantity

available <= 0  AND NOT allow_backorder  → OUT_OF_STOCK
available <= low_stock_threshold          → LOW_STOCK
ngược lại                                  → IN_STOCK
```

### 4.1 Quy tắc số lượng

| # | Quy tắc | Evidence |
|---|---|---|
| I1 | `quantity_on_hand` ≥ 0 | `InventoryItem.java:51` + `CK_inventory_items_quantity_on_hand_nonnegative` |
| I2 | `reserved_quantity` ≥ 0 | `:90` + CHECK |
| I3 | `reserve(qty)`: qty > 0; cần đủ available trừ khi backorder | `:74-84` |
| I4 | `release(qty)`: qty > 0; không để reserved âm | `:86-92` |
| I5 | `deduct(qty)`: qty > 0; trừ **cả** on_hand **và** reserved | `:94-104` |
| I6 | `adjustOnHand(delta)`: không được thành âm; không được < reserved (trừ backorder) | `:106-116` |
| I7 | `update(...)`: kiểm tra tương tự, cho phép **set trực tiếp** | `:118-132` |
| I8 | `low_stock_threshold` mặc định 5 | `:53`, `V10:7` |
| I9 | **1 inventory item / 1 variant** | `UX_inventory_items_variant` `V10:14` |
| I10 | Tạo item lazily khi admin gọi API lần đầu | `InventoryService.getOrCreateInventoryItem()` `:84-96` |

### 4.2 Vì sao `deduct` trừ cả reserved (I5)

```java
public void deduct(int quantity) {
    if (quantity <= 0) throw new InvalidRequestException("Deduct quantity must be positive");
    if (this.quantityOnHand < quantity && !allowBackorder) throw new InvalidRequestException("Insufficient on-hand stock to deduct");
    this.quantityOnHand = Math.max(0, this.quantityOnHand - quantity);
    this.reservedQuantity = Math.max(0, this.reservedQuantity - quantity);
    this.updatedAt = LocalDateTime.now();
}
```

Mô hình nghiệp vụ là **reserve → deduct** (giữ chỗ khi thêm vào giỏ, trừ thật khi checkout).
Nhưng code hiện tại: `CartService.addItem()` **không** reserve (chỉ validate, `:191-201`),
`OrderService.checkout()` gọi `deduct` trực tiếp (`:69`).

⇒ `reserve()`/`release()` **hiện không có caller** trong luồng nghiệp vụ. Grep
`reserveStock|releaseStock` chỉ khớp trong `InventoryService` tự tham chiếu.

**Trạng thái: OBSERVED** — dead API chờ tích hợp.

### 4.3 Vì sao `getAvailableQuantity` không check backorder

`getAvailableQuantity()` (`:59-61`) luôn trả `on_hand - reserved`, kể cả khi hết hàng và cho backorder.
Chỉ `getStatus()` mới xét `allowBackorder` (`:65`). Frontend hiển thị `availableQty` (VD
`CartService.java:249`) nên khách vẫn thấy "0" dù cho phép đặt trước.

**Trạng thái: OBSERVED inconsistency** giữa `availableQuantity` và `status`.

## 5. Vòng đời Cart

Cart **không có status**. Vòng đời là chuỗi cộng dồn item.

### 5.1 Quy tắc

| # | Quy tắc | Evidence |
|---|---|---|
| C1 | `GET /cart` không tạo cart — trả `CartResponse.empty()` | `CartService.java:98-101` |
| C2 | `POST`/`PUT`/`DELETE` mới tạo cart nếu chưa có | `getOrCreateCartEntity()` `:67-94` |
| C3 | 1 variant chỉ có **1 dòng** trong cart — thêm lại là **cộng dồn số lượng** | `UX_cart_items_cart_variant` `V12:30`; `CartService.java:122-136` |
| C4 | Giá luôn là **giá hiện tại** của variant | `CartService.mapToCartResponse()` |
| C5 | `PUT` với `quantity <= 0` ⇒ **xoá dòng** (không set 0) | `:149-155` |
| C6 | Kiểm tra tồn kho dựa trên **tổng trong giỏ**, không chỉ phần thêm | `:123-126` `targetQty = currentQtyInCart + request.quantity()` |
| C7 | Giỏ guest hợp nhất vào user khi đăng nhập | `:78` `cart.linkUser(userId)` |
| C8 | Checkout **xoá sạch** giỏ | `OrderService.java:129` `clearCart()` |
| C9 | Không tự xoá giỏ hết hạn — token tồn tại mãi | `V12:4` không có TTL |
| C10 | Variant hoặc sản phẩm ngừng bán ⇒ `inStock=false`, không checkout được | `CartService.mapToCartResponse()` |

### 5.2 Vì sao C4 dùng giá hiện tại

Trước 2026-12-23 đơn chốt theo giá lúc thêm vào giỏ, có thể đã cũ nhiều ngày. Nay giỏ và đơn dùng giá hiện tại; frontend gửi
`expectedSubtotal`, lệch với server thì trả 409 để khách xem lại chứ không âm thầm đổi giá.

### 5.3 Vì sao C9 không có TTL

`Cart` không có cột hết hạn; `updated_at` có nhưng không được job nào đọc.
Giỏ hàng khách mơ hồ sẽ tích tụ vô hạn.

**Trạng thái: OBSERVED** — cần quyết định retention.

## 6. Vòng đời Order

```mermaid
stateDiagram-v2
    [*] --> PENDING: POST /checkout
    PENDING --> CONFIRMED: admin PUT /status
    CONFIRMED --> PROCESSING: admin
    PROCESSING --> SHIPPED: admin
    SHIPPED --> DELIVERED: admin
    PENDING --> CANCELLED: admin (hoàn kho)
    CONFIRMED --> CANCELLED: admin (hoàn kho)
    PROCESSING --> CANCELLED: admin (hoàn kho)
    SHIPPED --> CANCELLED: báo giao thất bại, chờ hàng hoàn
    DELIVERED --> [*]
    CANCELLED --> [*]
```

### 6.1 Quy tắc

| # | Quy tắc | Evidence |
|---|---|---|
| O1 | Order tạo luôn ở `PENDING` + `PaymentStatus.PENDING` | `OrderService.java:90-91` |
| O2 | `orderNumber` = `HS-{yyyyMMdd}-{6 hex}` | `:248-252` |
| O3 | Giỏ rỗng ⇒ không cho checkout | `:63-65` → `InvalidRequestException` |
| O4 | Trừ tồn kho **trước** khi tạo order (cùng transaction) | `:68-70` |
| O5 | Đơn mới có `shippingFee = 0`, `shippingFeeConfirmed = false` (**chưa báo phí**, không phải miễn phí). Admin nhập phí trước khi giao và trước khi thanh toán | `OrderService.adminUpdateShippingFee()` |
| O6 | `totalAmount = subtotal + shippingFee - discountAmount` | `:75` |
| O7 | `currency` lấy từ cart | `:92` |
| O8 | Order item **snapshot** tên/slug/sku/giá/thumbnail | `:111-124` |
| O9 | `attributes_json` serialize từ variant attributes | `:103-109` |
| O10 | Checkout **không yêu cầu đăng nhập** | `SecurityConfig.java:122` `permitAll` |
| O11 | Xoá cart sau khi tạo order | `:129` |
| O12 | Trạng thái đi tới. `DELIVERED` và `CANCELLED` là cuối. Đơn `SHIPPED` đóng bằng luồng giao thất bại | `OrderStatus.canTransitionTo()`, `FailedDeliveryService` |
| O13 | Hủy trước bàn giao hoàn đủ lượng theo đơn. Báo giao thất bại đóng đơn, đưa vào Hàng hoàn để xác nhận hàng về và kiểm từng dòng. Chỉ số còn bán được cộng lại theo biến thể gốc. Số hỏng được lưu và số thiếu tính từ số đã gửi trừ số đã kiểm | `OrderService`, `FailedDeliveryService`, V38 |
| O14 | Hủy lần 2 ⇒ **không** hoàn kho lần nữa | `OrderService.adminUpdateOrderStatus()` |
| O15 | Cùng `checkoutKey` ⇒ trả lại đơn đã tạo, không tạo đơn mới | `UX_orders_checkout_key` (V14) |
| O16 | Khóa dòng tồn kho khi trừ, theo thứ tự `variantId` | `InventoryService.lockInventoryItem()` |
| O18 | Nhận đơn và phí ship lưu cùng lúc; chỉ từ `PENDING`; gọi lại với cùng phí thì không đổi gì, khác phí thì 409 | `OrderService.adminConfirmOrder()` |
| O19 | `CANCELLED` + `PAID` = shop còn nợ khách tiền. Đơn giao thất bại hiện ở Hàng hoàn tới lúc chốt kiểm, sau đó vào nhóm trả lại tiền nếu vẫn còn nợ. Ghi đã trả tiền không cộng tồn | `OrderBoardRepository` |
| O20 | Báo cáo lấy tiền hàng sau giảm giá của đơn `CONFIRMED`, `PROCESSING`, `SHIPPED`, `DELIVERED` theo ngày đặt. Doanh thu ròng trừ tiền hàng đã hoàn theo ngày chốt phiếu giờ Việt Nam. Báo cáo loại phí giao và đơn hủy, chỉ cộng phiếu `REFUND` ở trạng thái `COMPLETED` | `SalesRepository`, `SalesService` |
| O21 | Banner hiện từ ngày đầu tới hết ngày cuối (trống = tới khi gỡ), tối đa 3 cái bắt đầu gần nhất; món đã ẩn hoặc danh mục đã tắt thì banner mở tất cả các món | `BannerService`, `BannerRepository.findShowing()` |
| O22 | Bài viết hiện từ `published_on`; ngày ở tương lai là hẹn đăng. Món dưới bài tính lại mỗi lần mở (tối đa 8), bài khác lấy theo hashtag chung (tối đa 3) | `ArticleService`, `ArticleReader` |
| O23 | Tắt nhận đơn thì `checkout` trả 409; bấm lại với `checkoutKey` của đơn đã tạo vẫn nhận lại đơn đó. Đơn cũ vẫn xem và xử lý bình thường | `OrderService.checkout()`, `ShopSettingsService.isOrderingOpen()` |
| O24 | Khách thấy nơi chuyển tiền khi đơn là `BANK_TRANSFER`, thanh toán `PENDING`, chưa hủy và đã báo phí ship | `Order.isWaitingForTransfer()` |
| O25 | Khách trả giá thấp nhất trong các đợt giảm đang chạy có giá thấp hơn giá thường; tính cả ngày đầu và ngày cuối, theo đồng hồ máy chủ. Giá đổi trong lúc đặt thì `expectedSubtotal` lệch và trả 409 | `PriceService`, `ProductSearchRepository` (`OFFER`) |
| O26 | Lưu đợt giảm: ngày kết thúc bắt buộc và chưa qua, mỗi giá phải thấp hơn giá đang bán | `PromotionService` |
| O17 | SĐT chuẩn hóa về dạng `0xxxxxxxxx`; email và quận/huyện không bắt buộc | `PhoneNumbers`, `CheckoutRequest` |

### 6.2 Hoàn kho đúng một lần

Hủy trước bàn giao khóa dòng đơn và hoàn đủ trong cùng giao dịch đổi trạng thái. Với hàng hoàn sau giao thất bại, chốt kiểm khóa dòng đơn và ghi kết quả cùng lần cộng tồn. Gửi lại cùng kết quả trả phiếu đã lưu.
Lỗi hoàn kho 2 lần (KI-08) đã sửa 2026-12-23.

### 6.3 O9 nuốt lỗi serialize

```java
// OrderService.java:103-109
if (item.attributes() != null && !item.attributes().isEmpty()) {
    try { attrJson = objectMapper.writeValueAsString(item.attributes()); }
    catch (JacksonException ignored) { }
}
```

Nếu serialize lỗi ⇒ order vẫn tạo, `attributes_json = null`, **không log gì**.

**Trạng thái: OBSERVED** — vi phạm `AI_RULES.md` N11.

### 6.4 Truy vấn đơn hàng

| Endpoint | Quyền | Ownership check | Evidence |
|---|---|---|---|
| `GET /orders/{orderNumber}` | `authenticated` | **CÓ** — không phải chủ đơn thì 404 | `OrderService.getOwnOrder()` |
| `POST /orders/lookup` | `permitAll` | Mã đơn + SĐT phải khớp | `OrderService.lookupOrder()` |
| `GET /orders/my-orders` | `authenticated` | **CÓ** — `findAllByUserIdOrderByCreatedAtDesc` | `OrderService.java:145` |

### 6.5 PaymentMethod — giá trị chưa dùng

`PaymentMethod` có 4 giá trị (`PaymentMethod.java:3-7`): `COD`, `BANK_TRANSFER`, `VNPAY`, `MOMO`.
**Không có** cổng thanh toán nào. Tất cả đều tạo order với `PaymentStatus.PENDING` (`:90`).

⇒ `VNPAY`/`MOMO` là giá trị **chưa hoạt động**. Không có validation chặn chọn chúng.
`/admin/payments` chỉ lưu localStorage.

**Trạng thái: OBSERVED** — enum liệt kê tính năng tương lai nhưng không có nhãn.

## 7. Vòng đời Category

```mermaid
stateDiagram-v2
    [*] --> ACTIVE: tạo với is_active=true (mặc định)
    [*] --> INACTIVE: tạo với is_active=false
    ACTIVE --> INACTIVE: PUT is_active=false
    INACTIVE --> ACTIVE: PUT is_active=true
```

### 7.1 Quy tắc

| # | Quy tắc | Evidence |
|---|---|---|
| G1 | Mô hình **adjacency list** (`parent_id`) | `V2:3` |
| G2 | Root: `parent_id = NULL` | `V2:3` |
| G3 | Không tự làm cha của chính mình | `CategoryService.java:71-73` → 409; `CK_categories_not_self_parent` `V2:17` |
| G4 | Không tạo chu trình **gián tiếp** (A→B→C→A) | `validateNoCycle()` `:231-254` → 409 |
| G5 | Có danh mục con ⇒ **không xoá** | `:114-116` → 409 |
| G6 | Có sản phẩm tham chiếu ⇒ **không xoá** (kể cả product ARCHIVED) | `:121-123` → 409 |
| G7 | Leaf không tham chiếu ⇒ xoá được | `:117-119` |
| G8 | Sắp xếp: `sort_order` ASC, rồi `name` ASC | `:130` |
| G9 | **Ẩn danh mục con của danh mục ẩn** — không tự nâng lên root | `:148-150`, `:172,196` |
| G10 | Slug unique toàn cục, ASCII lowercase, dấu `-` | `UX_categories_slug`; `SlugNormalizer.java:12-33` |

### 7.2 Vì sao G9 quan trọng

`getPublicCategoryTree()` (`:156-180`) chỉ thêm root **nếu** `root.isActive()` (`:172`).
Và `buildTree()` chỉ đệ quy vào con **nếu** `child.isActive()` (`:196`).

`getPublicCategoryBySlug()` (`:144-153`) gọi `isAncestryActive()` (`:208-229`) đi ngược lên root,
trả 404 nếu bất kỳ tầng nào không active.

⇒ Cả 2 đường đều tuân thủ G9. `docs/catalog-category.md:29-30` mô tả đúng hành vi này.

### 7.3 Vì sao G4 cần ở tầng ứng dụng

`CK_categories_not_self_parent` (`V2:17`) chỉ chặn self-parent. Chu trình gián tiếp **không** chặn
được bằng CHECK constraint đơn giản (cần trigger).

`validateNoCycle()` ngoài ra còn **phát hiện chu trình có sẵn trong cây** và abort (`:244-245`) —
lưới an toàn chống vòng lặp vô hạn.

### 7.4 Phát hiện vấn đề hiệu năng

`isAncestryActive()` (`:208-211`) gọi `categoryRepository.findAll()` — **toàn bộ bảng** — mỗi lần
tra cứu 1 category theo slug. `validateNoCycle()` (`:232-234`) cũng vậy.

**Trạng thái: OBSERVED** — N+1/full-scan mỗi request. Sửa được bằng cách nạp 1 lần rồi
tra cứu trong map, hoặc thêm index/recursive CTE.

## 8. Vòng đời Brand

| # | Quy tắc | Evidence |
|---|---|---|
| B1 | **Phẳng** — không phân cấp | `Brand.java` không có `parentId` |
| B2 | `name` và `slug` **cùng** unique toàn cục | `UX_brands_name`, `UX_brands_slug` `V3:19-20` |
| B3 | `is_active` quyết định hiển thị storefront | `BrandService.getPublicActiveBrands()` `:141-147` |
| B4 | Brand inactive **vẫn** hiện trong admin API | `getAllBrands()` `:126-131` không filter |
| B5 | Sort: `sort_order` ASC, `name` ASC | `:127`, `:142` |
| B6 | `websiteUrl` chỉ nhận `http`/`https`, phải absolute, phải có host | `validateWebsiteUrl()` `:170-191` |
| B7 | Có sản phẩm tham chiếu ⇒ không xoá | `:118-120` → 409 |
| B8 | Tên ≤ 120 ký tự | `:164-166` |
| B9 | `PUT` **xóa** field nullable không gửi (strict PUT) | `:92-95` set null; `docs/catalog-brand.md:24` |

### 8.1 Vì sao B6 quan trọng

`websiteUrl` có thể render ra thẻ `<a href>`. Nếu cho phép `javascript:` ⇒ XSS.
`validateWebsiteUrl()` chặn bằng cách kiểm tra `uri.getScheme()` phải là `http`/`https` (`:182-184`)
và `uri.getHost()` không rỗng (`:185-187`).

⇒ Đây là **điểm bảo mật đã làm đúng**.

### 8.2 B9 — PUT semantics gây mất dữ liệu

```java
// BrandService.java:92-95
brand.setDescription(request.description() != null ? request.description().trim() : null);
brand.setLogoUrl(request.logoUrl() != null ? request.logoUrl().trim() : null);
brand.setWebsiteUrl(request.websiteUrl() != null ? request.websiteUrl().trim() : null);
```

Client gửi payload thiếu `logoUrl` ⇒ **xoá logo**. Đúng REST strict-PUT nhưng dễ mất dữ liệu nếu
form frontend không gửi đủ field.

**Trạng thái: OBSERVED** — rủi ro do frontend, cần kiểm tra form admin gửi đủ field không.

## 9. Quy tắc thuộc tính

### 9.1 Attribute (định nghĩa toàn cục)

| # | Quy tắc | Evidence |
|---|---|---|
| A1 | `name` và `slug` unique toàn cục | `V4:11-12` |
| A2 | Có AttributeValue ⇒ **không xoá** được | `AttributeService.java:86-88` → 409 |
| A3 | Được gán cho product ⇒ **không xoá** được | `:97-99` |
| A4 | Giá trị/slug unique **trong phạm vi attribute** | `V4:29-30` |
| A5 | AttributeValue được gán cho product ⇒ **không xoá** được | `:185-187` → 409 |
| A6 | `sort_order` không âm | `CK_attributes_sort_order_nonnegative` `V4:13` |

### 9.2 ProductAttribute (gán attribute cho product)

| # | Quy tắc | Evidence |
|---|---|---|
| PA1 | 1 attribute gán 1 lần cho 1 product | `UX_product_attributes_product_attribute` `V6:11` |
| PA2 | Giá trị gán phải thuộc **đúng** attribute | `ProductAttributeService.java:120-122` → `InvalidRequestException` |
| PA3 | Có giá trị gán ⇒ **không xoá** assignment | `:98-100` → 409 |
| PA4 | **Không** copy text vào bảng gán — chỉ FK | `docs/catalog-product-attributes.md:14` |
| PA5 | Sort bằng `sortOrder` | `:73`, `:149` |

### 9.3 Tương tác 3 tầng thuộc tính

```text
Attribute (định nghĩa: "Màu sắc")
  └── AttributeValue (lựa chọn: "Đen", "Trắng")
        │
        ├── product_attribute_values (gán value vào product)
        │     ▲
        │     └── product_attributes (gán attribute vào product)
        │
        └── variant_attribute_values (gán value vào variant)
              ▲
              └── trỏ tới product_attributes (KHÔNG tới attribute trực tiếp)
```

**Quan sát:** `variant_attribute_values` tham chiếu `product_attributes.id` chứ không phải
`attributes.id` (`V8:38`, `ProductVariant.java:23`).

⇒ Một variant chỉ gán được value của attribute **đã gán cho product** (V9 trong
`ProductVariantService.validateAttributeAssignments()` `:215-216` kiểm tra `findByIdAndProductId`).

**Đây là ràng buộc nghiệp vụ quan trọng** — đảm bảo mọi variant đều có thuộc tính hợp lệ với product.

### 9.4 Product ARCHIVED giữ assignment

`docs/catalog-product-attributes.md:16-17`: sản phẩm ARCHIVED giữ toàn bộ assignment, nhưng
**không sửa được**. Xác minh: mọi method ghi đề gọi `productService.getActiveProductOrThrow()`
(`ProductAttributeService.java:44,84,94,114,163,175`).

⇒ Đồng thời chặn xoá Attribute/AttributeValue đang được gán cho product ARCHIVED
(`AttributeService.java:97,185`). Đúng — nếu cho xoá thì assignment của product ARCHIVED sẽ mất FK.

## 10. Quy tắc Identity

| # | Quy tắc | Evidence |
|---|---|---|
| I-1 | Đăng ký luôn tạo role `CUSTOMER` | `AuthService.java:51` |
| I-2 | Email phải unique, so khớp **không phân biệt hoa thường** | `existsByEmail(normalizeEmail())` `:43` |
| I-3 | Email chuẩn hoá `trim().toLowerCase(Locale.ROOT)` | `:95-97` |
| I-4 | Tên chuẩn hoá `trim()` + collapse whitespace | `:100` |
| I-5 | `password` phải khớp `confirmPassword` | `:36-38` → `InvalidRequestException` |
| I-6 | Đổi mật khẩu cần **mật khẩu hiện tại đúng** | `:83-85` |
| I-7 | Mật khẩu lưu qua `PasswordEncoder`, không lưu plaintext | `:50`, `SecurityConfig.java:42` |
| I-8 | Login sai ⇒ message **chung** cho mọi lỗi xác thực | `AuthController.java:89` |
| I-9 | `is_active = false` ⇒ Spring Security từ chối login | `SecurityConfig.java:55` `.disabled(!account.isActive())` |
| I-10 | Khóa/mở khách hàng qua `PUT /admin/customers/{id}/status`; chỉ tác động tài khoản `CUSTOMER` | `AdminCustomerService` |
| I-11 | `ADMIN` là chủ shop; `STAFF` chỉ có các `StaffPart` được giao, ít nhất một phần | `StaffService` |
| I-12 | Không tự khóa, không tự hạ quyền; luôn còn ít nhất một chủ shop đang hoạt động | `StaffService` |
| I-13 | Mật khẩu tạm phải đổi ở lần đăng nhập đầu; trước đó tài khoản không có quyền nào | `SignedInUser` |
| I-14 | Khóa, đổi quyền, đổi mật khẩu có tác dụng ngay với phiên đang mở | `ActiveAccountFilter` |
| I-15 | Sai mật khẩu 5 lần với một email ⇒ đợi 15 phút, kể cả khi sau đó gõ đúng | `LoginLimiter` |
| I-16 | Sửa giá, số lượng bằng tay, hủy đơn, đổi đợt giảm giá đều ghi nhật ký kèm người làm | `ShopChangeLog` |

### 10.1 Vì sao I-2/I-8 quan trọng

Chuẩn hoá lowercase (I-3) + unique index (I-2) chặn email trùng khác hoa thường.
Message chung (I-8) chặn enumeration tài khoản qua login endpoint.

⇒ Hai lớp phòng thủ đúng chuẩn.

### 10.2 `totalSpent` của khách hàng

`AdminCustomerService.getAllCustomers()` (`:32-54`):

```java
List<Order> userOrders = orderRepository.findAllByUserId(account.getId());
BigDecimal totalSpent = userOrders.stream()
        .filter(o -> o.getOrderStatus() != OrderStatus.CANCELLED)
        .map(Order::getTotalAmount)
        .reduce(BigDecimal.ZERO, BigDecimal::add);
```

Loại trừ đơn CANCELLED — đúng. **Nhưng** không lọc `PaymentStatus`. Đơn `PENDING` (COD chưa thu tiền)
vẫn được tính vào "tổng chi tiêu".

**Trạng thái: OBSERVED** — câu hỏi nghiệp vụ: `totalSpent` nghĩa là "đặt hàng" hay "đã thanh toán"?

Ngoài ra gọi `findAllByUserId` **cho từng user** trong vòng lặp (`:36`) ⇒ N+1 query.

## 11. Quy tắc danh mục cấp hình storefront

Frontend có **taxonomy tĩnh** 10 nhóm (`docs/frontend-commerce-positioning.md:27-38`):
Nhà bếp, Gia dụng, Điện gia dụng, Lưu trữ & sắp xếp, Vệ sinh nhà cửa, Phòng tắm,
Chăm sóc cá nhân, Học tập & văn phòng, Du lịch & tiện ích, Đồ dùng khác.

`docs/frontend-commerce-positioning.md:66-69` nói rõ: taxonomy này **presentation-only**, không dùng
DB ID, **không phải** contract Category production.

**Đã chốt 2026-12-24:** menu, trang chủ, danh sách và trang chi tiết đều dùng danh mục thật từ `GET /api/v1/categories`;
taxonomy tĩnh và fixture không còn trang nào dùng.

### 11.1 Danh sách, tìm kiếm, món liên quan (`ProductSearchRepository`)

| Quy tắc | Nội dung |
|---|---|
| Tìm | Mọi từ đều phải khớp ở tên, danh mục, danh mục cha, hãng hoặc mô tả ngắn. Gõ có dấu thì so có dấu; không ra gì thì so lại không dấu |
| Từ đồng nghĩa | `SearchTerm.SAME_GOODS` ("chăn" = "mền"); chỉ khớp cả từ, để "vớ" không ra "vớt" |
| Danh mục | Gồm cả danh mục con đang bật; `productCount` cũng đếm như vậy. Danh mục 0 món bị ẩn ở trang khách |
| Bán chạy | Tổng số lượng trong đơn không hủy, 30 ngày gần nhất |
| Giá trong câu tìm | "dưới 300k", "trên 1tr5", "từ 100 đến 200 nghìn"; "khoảng" hoặc chỉ ghi giá thì cộng trừ 20%. Cỡ ("26 cm") không phải giá. Luật nằm ở `ShoppingQuery` |
| Không có món đúng | Thử sửa chữ, rồi món hết hàng, món giá khác, món gần giống; `reading.match` cho biết đang ở mức nào, trang phải ghi ra |
| Món gần nhất (`findNearest`) | Còn hàng trước; điểm: cùng loại 40, cùng nhóm 15, chữ giống nhau tới 30 (TF-IDF của tên và mô tả ngắn), mua cùng 10 mỗi đơn (tối đa 30), chung thuộc tính 5 (tối đa 15), giá lệch dưới 30% 10 |
| Giá 0 | Coi là chưa có giá: hiện "Liên hệ", xếp cuối, không cho thêm vào giỏ ở trang khách |

## 12. Quy tắc không có state machine

| Thực thể | Có state machine? | Hệ quả |
|---|---|---|
| `Product` | **CÓ** — `archive()` + guard | Ổn định |
| `ProductVariant` | **CÓ** — `archive()` + guard | Ổn định |
| `Order` | **CÓ** — `OrderStatus.canTransitionTo()` | Ổn định |
| `Category` | `is_active` boolean, không có transition guard | Ổn |
| `Brand` | `is_active` boolean | Ổn |
| `Attribute` | `active` boolean | Ổn |
| `Cart` | Không có status | Ổn |
| `Inventory` | Status tính toán | Ổn |


