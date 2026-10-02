# ARCHITECTURE

> Giải thích kiến trúc cho người đọc. Đặc tả kèm `file:line` cho AI: [`AI_ARCHITECTURE.md`](AI_ARCHITECTURE.md).

## 1. Tổng quan

HomeStore gồm **2 ứng dụng độc lập** và **1 database**. Không có message queue, không có cache
tầng, không có dịch vụ bên thứ ba.

```mermaid
flowchart LR
    U([Người dùng<br/>trình duyệt])
    W["Frontend<br/>homestore-web<br/>Next.js 16 · React 19<br/>:3000"]
    A["Backend API<br/>homestore-api<br/>Spring Boot 4.1 · Java 17<br/>:18080"]
    D[("SQL Server 2022<br/>Docker :1433<br/>15 bảng")]

    U -->|"HTTP"| W
    W -->|"HTTP qua Next.js rewrite<br/>/api/backend/* → /api/*"| A
    A -->|"JDBC + Flyway"| D
    W -.->|"RSC: fetch thẳng<br/>HOMESTORE_API_ORIGIN"| A

    style W fill:#e6f0e9,stroke:#2f6b49
    style A fill:#f0e8d7,stroke:#995c0d
    style D fill:#eef,stroke:#445
```

**Vì sao frontend gọi API theo 2 đường?**

| Đường | Khi nào | Cách |
|---|---|---|
| `/api/backend/v1/...` | Trong **client component** (nút bấm, submit form) | Next.js **rewrite** chuyển tiếp tới backend. Request vẫn cùng origin |
| `${HOMESTORE_API_ORIGIN}/api/v1/...` | Trong **server component** (tải trang) | `fetch` thẳng từ Node server, tự chuyển cookie phiên sang header `Cookie` |

Cả hai đều **giữ được cookie phiên** — đó là lý do không cần CORS.

## 2. Vì sao không cần CORS

```mermaid
flowchart LR
    B[Trình duyệt<br/>origin: localhost:3000]
    R["Next.js rewrite<br/>(cùng process)"]
    A[Backend :18080]

    B -->|"POST /api/backend/v1/cart/items<br/>Origin: localhost:3000"| R
    R -->|"POST /api/v1/cart/items<br/>Origin: localhost:3000"| A
    A -.->|"Không kiểm tra Origin<br/>không có CorsConfiguration"| R
    R -.->|"| Set-Cookie: JSESSIONID"| B
```

Trình duyệt **chỉ** thấy một origin là `localhost:3000`. Next.js làm trung gian nên trình duyệt
không coi đây là request cross-origin.

Kết quả: **backend không có bất kỳ cấu hình CORS nào.** Xác nhận bằng cách tìm kiếm `Cors`
trong toàn bộ mã Java — **0 kết quả**.

Cấu hình rewrite rất ngắn — toàn bộ nằm trong `next.config.ts`:

```ts
source: '/api/backend/:path*',
destination: `${apiOrigin}/api/:path*`,
```

**Nếu muốn chạy frontend và backend ở hai domain khác nhau**, phải thêm cấu hình CORS ở backend.
Khi đó phải đặt cookie phiên là `SameSite=None; Secure` để trình duyệt gửi kèm. Hiện chưa có.

## 3. Backend — các tầng

```mermaid
flowchart TD
    subgraph EXT["Lớp ngoài"]
        C["@RestController<br/>api/"]
    end
    subgraph APP["Tầng ứng dụng"]
        S["@Service<br/>application/"]
    end
    subgraph DOM["Tầng nghiệp vụ"]
        E["@Entity · @Table<br/>domain/"]
    end
    subgraph INF["Tầng hạ tầng"]
        R["JpaRepository<br/>@Repository JDBC<br/>infrastructure/"]
    end

    C -->|gọi| S
    C -->|"đọc repo để lấy<br/>user hiện tại"| R
    S -->|gọi| E
    S -->|gọi| R
    S -->|"gọi service<br/>của feature khác"| S
    R --> E
    DB[(SQL Server)]
    R --> DB

    style APP fill:#e6f0e9
    style DOM fill:#f0e8d7
```

### 3.1 Ví dụ cụ thể: tạo sản phẩm

Đọc từ ngoài vào:

| Bước | File | Việc |
|---|---|---|
| 1 | `AdminProductController.java` | Nhận JSON, `@Valid` kiểm tra, gọi service |
| 2 | `ProductService.createProduct()` | Chặn tạo ở trạng thái `ARCHIVED`; gọi `CategoryService` + `BrandService` để kiểm tra danh mục và thương hiệu có tồn tại; sinh slug; chuẩn hoá text |
| 3 | `Product.java` | Constructor đặt mặc định `status = DRAFT` |
| 4 | `ProductRepository.saveAndFlush()` | Ghi DB |
| 5 | Nếu trùng slug | Database trả lỗi → `ConstraintViolationDetector` dò tên constraint → `ResourceConflictException` → **HTTP 409** |

### 3.2 Vì sao phải bắt lỗi constraint

Có **hai** lớp kiểm tra trùng lặp có chủ ý:

```text
Lớp 1 (nhanh, thân thiện):  if (existsBySlug(slug)) throw ResourceConflictException
Lớp 2 (chống race):         INSERT → DB trả lỗi 2601/2627 → dò tên constraint → 409
```

Lớp 1 cho thông báo đẹp. Lớp 2 bắt trường hợp hai request chạy song song — cả hai đều pass kiểm tra
`existsBySlug` rồi mới insert, và chỉ một request thắng.

Vì sao phải dựa vào **tên constraint**? Xem [`AI_DATABASE.md`](AI_DATABASE.md) mục 10.1 — đây là
điểm yếu: đổi tên constraint trong SQL là hỏng toàn bộ mapping lỗi.

## 4. Luồng chính — Checkout

Đây là luồng ghi tiền, nên chi tiết hơn các luồng khác.

```mermaid
sequenceDiagram
    autonumber
    participant U as Người dùng
    participant FE as Next.js
    participant SEC as Spring Security
    participant CC as CheckoutController
    participant OS as OrderService
    participant CS as CartService
    participant IS as InventoryService
    participant DB as SQL Server

    U->>FE: Bấm "Đặt hàng"
    FE->>FE: getCsrfToken()<br/>GET /auth/csrf
    FE->>SEC: POST /api/v1/checkout<br/>Cookie phiên + X-CSRF-TOKEN + X-Cart-Token
    SEC->>SEC: Kiểm tra CSRF token
    SEC->>CC: Cho qua (permitAll)
    CC->>CC: Đọc token giỏ từ header/cookie<br/>Đọc userId từ phiên (nếu có)
    CC->>OS: checkout(token, userId, request)

    rect rgb(230, 240, 233)
    Note over OS,DB: @Transactional — thành công hoặc rollback toàn bộ
    OS->>CS: getCart(token, userId)
    CS->>DB: SELECT giỏ + biến thể + tồn kho
    DB-->>CS: items + giá
    CS-->>OS: CartResponse

    OS->>OS: Giỏ rỗng?<br/>→ lỗi 400
    OS->>OS: Mã đơn = "HS-" + ngày + 6 ký tự ngẫu nhiên

    loop Mỗi món trong giỏ
        OS->>IS: deductStock(variantId, số lượng)
        IS->>IS: Kiểm tra đủ tồn (trừ khi cho đặt trước)
        IS->>DB: UPDATE inventory_items
    end

    OS->>DB: INSERT orders
    loop Mỗi món
        OS->>DB: INSERT order_items<br/>(snapshot tên, giá, sku, ảnh)
    end

    OS->>CS: clearCart(token, userId)
    CS->>DB: DELETE cart_items
    end

    OS-->>CC: OrderResponse
    CC-->>FE: HTTP 201 + JSON
    FE-->>U: Trang xác nhận đơn hàng
```

### 4.1 Ba điều đáng chú ý

**a) Trừ tồn kho trước, tạo đơn sau.**
Cả hai nằm trong cùng một transaction. Nếu `INSERT orders` lỗi (ví dụ trùng mã đơn — xác suất
rất nhỏ với 16 triệu giá trị/ngày), toàn bộ thao tác trừ kho được hoàn tác. An toàn.

**b) `shippingFee` và `discountAmount` luôn bằng 0.**
Chưa có tính năng phí vận chuyển hay mã giảm giá. Tổng tiền = tiền hàng.

**c) Giá được chốt từ giỏ hàng, không đọc lại từ database.**
`order_items.unit_price` lấy từ giá lưu trong giỏ. Nghĩa là nếu admin tăng giá sau khi khách
bỏ hàng vào giỏ, khách vẫn mua với giá cũ. Có thể là chủ ý, có thể là sơ suất — đây là câu hỏi
cần maintainer xác nhận.

## 5. Luồng dữ liệu đọc — Trang danh sách sản phẩm

```mermaid
sequenceDiagram
    autonumber
    participant U as Người dùng
    participant SC as Server Component<br/>/products
    participant API as PublicProductService
    participant DB as SQL Server

    U->>SC: Mở /products
    SC->>API: fetch ${HOMESTORE_API_ORIGIN}/api/v1/products?page=0&size=100
    API->>DB: SELECT * FROM products WHERE status='ACTIVE'<br/>ORDER BY created_at DESC<br/>LIMIT 24
    Note over API,DB: Sau đó gọi thêm 5 truy vấn batch:<br/>danh mục, thương hiệu, ảnh,<br/>biến thể, tồn kho
    API->>API: Tính khoảng giá min/max<br/>Tính còn hàng hay không
    API-->>SC: DTO gồm tên, giá, ảnh, tồn kho
    SC-->>U: HTML
```

### 5.1 Một điểm cần biết

Backend **tối ưu** bằng cách gom nhiều truy vấn thành batch (`findAllById`, `findAllByProductIdIn`)
thay vì N+1. Nhưng có **một** chỗ không tối ưu:

```java
// PublicProductService.java:118
Map<Long, List<ProductVariant>> variantsMap = productVariantRepository.findAll()
        .stream()
        .filter(v -> productIds.contains(v.getProductId()) && v.getStatus() == VariantStatus.ACTIVE)
        .collect(...);
```

`findAll()` không có điều kiện ⇒ **tải toàn bộ bảng biến thể** rồi mới lọc trong bộ nhớ.
Đúng khi bảng nhỏ, sẽ chậm khi có nhiều sản phẩm. Đây là KI-10.

Cùng kiểu vấn đề ở `CategoryService.isAncestryActive()` (`:208-211`) — gọi `findAll()`
mỗi lần tra cứu 1 danh mục. Xem KI-12.

## 6. Xử lý lỗi — vì sao chọn HTTP status này

Mọi lỗi trả về đúng một định dạng: **RFC 9457 Problem Details** — kiểu JSON chuẩn quốc tế
cho lỗi API, content-type `application/problem+json`.

```json
{
  "type": "about:blank",
  "title": "Validation Failed",
  "status": 400,
  "detail": "Request validation failed",
  "errors": { "email": "must be a well-formed email address" },
  "requestId": "a1b2c3d4-e5f6-7890-abcd-ef1234567890"
}
```

| Tình huống | Status | Tại sao |
|---|---|---|
| Thiếu/sai định dạng trường | **400** | Client gửi sai ⇒ lỗi client, sửa request mới được |
| Email đã được đăng ký | **409** | Xung đột trạng thái: yêu cầu hợp lệ nhưng trái với dữ liệu hiện có |
| Danh mục còn sản phẩm tham chiếu, không xoá được | **409** | Cùng lý do — xung đột trạng thái |
| Sản phẩm đã lưu trữ, không sửa được | **409** | Cùng lý do |
| Không tìm thấy sản phẩm/danh mục | **404** | Không tồn tại trong hệ thống |
| Chưa đăng nhập mà cần đăng nhập | **401** | Thiếu/xác thực sai danh tính |
| Đã đăng nhập nhưng không đủ quyền | **403** | Đã biết bạn là ai, nhưng bạn không được phép |
| Lỗi database không lường trước | **500** | Lỗi hệ thống. Thông báo chung, **không** lộ chi tiết kỹ thuật ra ngoài |

### 6.1 Ba nguyên tắc đã áp dụng

**a) Không bao giờ trả thông tin kiểu "email này đã tồn tại" ở màn hình đăng nhập.**
Mọi lỗi đăng nhập đều trả cùng một câu *"Invalid email or password"*. Nếu phân biệt, kẻ tấn công
dò được email nào đã có tài khoản.

**b) Lỗi database không lộ chi tiết ra ngoài.**
Khi `DataIntegrityViolationException` xảy ra (không lường trước được), phản hồi trả thông báo
chung *"An unexpected error occurred"*. Chi tiết thật chỉ ghi vào log server kèm `requestId`
để tra cứu.

**c) Mỗi lỗi đều có `requestId`.**
Header `X-Request-Id` do client gửi lên sẽ được giữ nguyên (nếu hợp lệ) để đối chiếu giữa log
máy chủ và log trình duyệt. Filter kiểm tra: tối đa 128 ký tự, chỉ gồm chữ, số, `-`, `_`, `.`, `:`.
Giá trị không hợp lệ bị thay bằng UUID mới — **chống log injection**.

## 7. Kiến trúc frontend

### 7.1 Route group — quyết định quan trọng

```text
src/app/
├── layout.tsx              ← khung chung: font, CartProvider, WishlistProvider
├── (storefront)/           ← NHÓM: KHÔNG tạo segment URL
│   ├── layout.tsx              Header + Footer
│   ├── page.tsx                /
│   ├── products/               /products, /products/[slug]
│   ├── cart/  checkout/        /cart, /checkout
│   ├── login/ register/        + forgot-password, reset-password
│   ├── account/                ← có thêm layout riêng: chặn vào nếu chưa đăng nhập
│   └── orders/[orderNumber]/   ⚠️ nằm trong nhóm nhưng xem ghi chú bên dưới
├── admin/                 ← KHÔNG có layout chặn truy cập
└── dev/design-system/     ← trang xem token thiết kế
```

Dấu ngoặc `(storefront)` **không xuất hiện trong URL** — `/products` chứ không phải
`/(storefront)/products`.

**Ghi chú phát hiện được:** trang `/orders/[orderNumber]` nằm trong `(storefront)` nhưng lại
**không** có header/footer như các trang khác. Có thể là do route này được thêm sau mà quên
đặt chỗ. Xem KI-23.

### 7.2 Rác frontend

```mermaid
flowchart TD
    P[page.tsx<br/>Server Component] --> D["data/*.ts<br/>gọi API"]
    P --> M["model/*.ts<br/>kiểu dữ liệu"]
    P --> C["components/*.tsx<br/>giao diện"]
    D --> L["lib/auth/client.ts<br/>CSRF + fetch"]
    L --> R["/api/backend/*"]
    R --> N["Next.js rewrite"]
    N --> BE[Backend]
```

| Cấp | Được làm gì |
|---|---|
| `app/**/page.tsx` | Đọc `searchParams`, gọi hàm trong `data/`, truyền xuống component |
| `features/*/data/` | Gọi API. Client → `/api/backend/*`; Server → `${HOMESTORE_API_ORIGIN}/api/v1/*` |
| `features/*/model/` | Khai báo kiểu dữ liệu (TypeScript `interface`/`type`) |
| `features/*/components/` | Giao diện. Mỗi file một component |
| `components/` | Dùng chung giữa nhiều feature |
| `components/ui/` | Nút, input, badge, container, section, surface — bọc design token |
| `lib/auth/` | `client.ts` cho trình duyệt, `server.ts` cho server component |

### 7.3 3 kiểu render

| Kiểu | Dùng cho | Ví dụ |
|---|---|---|
| **Server Component** (mặc định) | Trang danh sách, chi tiết sản phẩm — chỉ đọc | `/products`, `/products/[slug]` |
| **Client Component** (`'use client'`) | Có nút bấm, form nhập, giỏ hàng | Form đăng nhập, bảng admin |
| **Route handler** | Không dùng — không có file `route.ts` | — |

### 7.4 Quản lý trạng thái

| Loại | Cơ chế | Ghi chú |
|---|---|---|
| Dữ liệu từ server | Fetch trong Server Component, truyền props | Không có thư viện cache |
| Giỏ hàng | React Context | Toàn bộ ứng dụng dùng chung |
| Danh sách yêu thích | Context + `localStorage` | Mất khi xoá dữ liệu trình duyệt |
| Biểu mẫu | `useState` cục bộ trong component | — |

> **Không có** SWR, React Query, Zustand hay Redux. Điều này có hệ quả: mỗi lần mở trang chi tiết
> sản phẩm, backend bị gọi **2 lần** cho cùng một dữ liệu (không có bộ nhớ đệm).

## 8. Design system

```mermaid
flowchart LR
    T["styles/tokens.css<br/>39 dòng<br/>15 màu · 4 font · 7 spacing<br/>4 radius · 2 shadow"]
    G["app/globals.css<br/>reset + focus ring"]
    U["components/ui/<br/>Button Badge Input<br/>Container Section Surface"]
    C["components/*, features/*"]

    T --> G
    G --> U
    U --> C
```

Token được khai báo trong khối `@theme` của Tailwind v4 — Tailwind v4 dùng cấu hình bằng CSS,
không có file `tailwind.config.js`.

| Nhóm | Ví dụ token |
|---|---|
| Màu nền | `--color-canvas`, `--color-surface`, `--color-surface-subtle` |
| Màu chữ | `--color-primary`, `--color-muted` |
| Màu thương hiệu | `--color-brand`, `--color-brand-hover`, `--color-brand-soft` |
| Trạng thái | `--color-success`, `--color-warning`, `--color-danger` |
| Khoảng cách | `--spacing-gutter-mobile/tablet/desktop`, `--spacing-section-sm/md/lg` |
| Bo góc | `--radius-control`, `--radius-surface`, `--radius-pill` |
| Bóng đổ | `--shadow-subtle`, `--shadow-elevated` |

Xem tất cả tại `/dev/design-system` khi chạy dev.

### 8.1 Vấn đề nhất quán đang tồn tại

| Nơi | Vấn đề |
|---|---|
| Phần lớn storefront | Dùng đúng token ✅ |
| Trang admin mới | Dùng màu mặc định của Tailwind (`bg-slate-900`, `bg-gray-50`) — **lệch** design system |
| `error.tsx` / `not-found.tsx` | Dùng `bg-gray-50`, **không** dùng token. Đồng thời bằng **tiếng Anh** trong khi toàn dự án dùng tiếng Việt |
| `/dev/design-system` | Ghi mã màu **khác** với `tokens.css` (ví dụ ghi `#F7F6F2` trong khi file token là `#f8faf7`) |

⇒ Trang xem token **không đáng tin** về màu thực tế. Sửa `tokens.css` là nguồn duy nhất.

## 9. Quy ước đặt tên

### 9.1 Backend

| Thành phần | Quy ước | Ví dụ |
|---|---|---|
| Package | `<context>[.<sub>].<tầng>` | `catalog.product.application` |
| Tầng | `api` · `application` · `domain` · `infrastructure` | — |
| Entity | Danh từ số nhiều, không hậu tố | `Product`, `Category`, `CartItem` |
| Bảng DB | Số nhiềi, `snake_case` | `cart_items`, `product_attribute_values` |
| Service | `<Entity>Service` | `ProductService`, `CategoryService` |
| Repository | `<Entity>Repository` | `ProductRepository` |
| DTO | `<Entity>Response`, `<Verb><Entity>Request` | `ProductResponse`, `CreateProductRequest` |
| Exception | `<Tình huống>Exception` | `ResourceNotFoundException` |

### 9.2 Tiền tố đặt tên ràng buộc database

| Loại | Tiền tố | Ví dụ |
|---|---|---|
| Khoá chính | `PK_` | `PK_products` |
| Khoá ngoại | `FK_` | `FK_products_category` |
| Duy nhất | `UX_` | `UX_products_slug` |
| Kiểm tra | `CK_` | `CK_products_status` |
| Index | `IX_` | `IX_products_category_status` |
| Giá trị mặc định | `DF_` | `DF_products_status` |

**Tên ràng buộc rất quan trọng** — mã Java dò chuỗi trong thông báo lỗi để biết lỗi là gì.
Đổi tên ràng buộc trong SQL mà không sửa Java ⇒ người dùng nhận thông báo "lỗi hệ thống" thay
vì thông báo có ý nghĩa. Chi tiết: [`AI_DATABASE.md`](AI_DATABASE.md) mục 10.1.

### 9.3 Frontend

| Thành phần | Quy ước | Ví dụ |
|---|---|---|
| Thư mục tính năng | `<tên>` | `cart`, `catalog`, `admin/orders` |
| Lớp dữ liệu | `data/<tên>-api.ts` | `cart-api.ts`, `admin-order-api.ts` |
| Kiểu dữ liệu | `model/<tên>.ts` | `model/cart.ts` |
| Component | `<Tên>Component.tsx` hoặc `<tên>-<vai trò>.tsx` | `ProductCard`, `admin-inventory-table.tsx` |
| Trang | `page.tsx` | — |

## 10. Ràng buộc kiến trúc quan trọng

| # | Ràng buộc | Vì sao |
|---|---|---|
| 1 | Hibernate **không** được tạo bảng | `ddl-auto: none`. Chỉ Flyway được đổi schema |
| 2 | Không bao giờ sửa migration đã chạy | Flyway so checksum, sửa là app không khởi động |
| 3 | Không trả thực thể JPA ra API | Lộ cấu trúc database, khó đổi schema |
| 4 | Endpoint mới phải khai báo quyền | Mặc định chặn tất cả |
| 5 | Tiền tệ dùng `BigDecimal` | Tránh sai số làm tròn |
| 6 | Mọi cột enum có ràng buộc `CHECK` | Database không nhận giá trị lạ |
| 7 | Không bỏ qua tầng | `api → application → domain` |
| 8 | Không tạo cụm chuyển trạng thái cho đơn hàng — **cần bổ sung** | Hiện admin đổi trạng thái tự do ⇒ bug hoàn kho 2 lần |

Danh sách đầy đủ + bằng chứng: [`AI_ARCHITECTURE.md`](AI_ARCHITECTURE.md), [`AI_CHANGELOG.md`](AI_CHANGELOG.md).
