# AI_WORKFLOW

> Quy trình bắt buộc trước / trong / sau khi sửa code.
> Nguồn: `AGENTS.md` mục 2 (source-of-truth), `AI_RULES.md` mục 14 (NEVER).

## 1. BEFORE EDIT

### 1.1 Đọc gì

| Tình huống | Đọc trước |
|---|---|
| **Luôn** | `AGENTS.md` → `docs/AI_CURRENT_STATE.md` |
| Chạm tầng/dependency | `docs/AI_ARCHITECTURE.md` |
| Chạm auth/cart/order/checkout | `docs/AI_SECURITY.md` |
| Chạm schema/entity/enum | `docs/AI_DATABASE.md` |
| Chạm business rule | `docs/AI_DOMAIN_RULES.md` |
| Chạm frontend | `docs/AI_ARCHITECTURE.md` mục 12 + `docs/frontend-design-system.md` |

### 1.2 Xác định scope

```bash
# Backend: tìm symbol
rg "class ProductService" homestore-api/src
rg "ProductStatus\." homestore-api/src

# Frontend: tìm route
rg --files homestore-web/src/app
```

### 1.3 Trace caller/callee — BẮT BUỘC

Không đoán. Với mỗi symbol sẽ sửa, trả lời 4 câu:

| Câu hỏi | Cách trả lời |
|---|---|
| Ai gọi nó? | Grep tên class/method trong toàn repo |
| Nó gọi ai? | Đọc file, liệt kê import + lời gọi |
| Có test nào bảo vệ? | Grep trong `homestore-api/src/test` |
| Đổi nó có ảnh hưởng module nào? | Vẽ ra, ghi vào báo cáo |

**Ví dụ thực tế:** sửa `ProductStatus` thêm giá trị `PENDING_REVIEW` ⇒ phải kiểm tra:

```bash
rg "ProductStatus\." homestore-api/src        # tất cả chỗ dùng
rg "CK_products_status" homestore-api/src     # CHECK constraint trong migration
```

⇒ Phải thêm `V14__...sql` sửa `CK_products_status`. **Không** sửa `V5`.

### 1.4 Đánh giá ảnh hưởng

| Loại thay đổi | Bắt buộc kiểm tra thêm |
|---|---|
| Entity field | Migration mới + `@Column` + CHECK constraint |
| Enum value | Migration sửa CHECK constraint |
| Endpoint path | **Cả frontend lẫn SecurityConfig** |
| HTTP status | Frontend error handling (`err?.detail`) |
| Response DTO field | Tất cả `interface` TS đọc field đó |
| Migration | Không bao giờ sửa file cũ |
| Security matcher | Thứ tự matcher (khớp trước thắng) |

### 1.5 Trạng thái trước khi sửa

```powershell
git status --short          # biết file nào đang dở — KHÔNG revert
git log --oneline -5        # hiểu vì sao code đang như vậy
```

> **14 file đang modified** (mục 10 ở `AI_CURRENT_STATE.md`) là công việc dở của developer.
> Sửa chung file ⇒ đọc `git diff` trước để không phá việc đang làm.

## 2. DURING EDIT

### 2.1 Thay đổi nhỏ nhất

| Nên | Không nên |
|---|---|
| Sửa 1 hàm, giữ signature | Đổi signature + mọi caller cùng lúc |
| Thêm 1 endpoint mới | Refactor cả module |
| Thêm test cho hành vi mới | Viết lại test cũ cho "sạch hơn" |
| Thêm `V16` migration | Sửa `V15` trở về trước |

### 2.2 Giữ hành vi

```java
// SAI — đổi hành vi khi refactor
public void archive() {
    this.status = VariantStatus.ARCHIVED;   // bỏ guard idempotent
    this.archivedAt = LocalDateTime.now();
}

// ĐÚNG — giữ guard
public void archive() {
    if (this.status != VariantStatus.ARCHIVED) { ... }
}
```

### 2.3 Không refactor phỏng đoán

Nếu thấy code xấu **nhưng không liên quan tới task** ⇒ ghi vào
`docs/AI_CURRENT_STATE.md` mục 6 (Technical debt), **không** sửa ngay.

Lý do: refactor tăng diff, tăng rủi ro, làm khó review, và có thể phá invariant
mà không có test bảo vệ.

### 2.4 Comment và message

| Loại | Ngôn ngữ | Ví dụ |
|---|---|---|
| Comment code | Tiếng Anh | `// Deduct inventory for all items in the cart` (`OrderService.java:67`) |
| Message validation (bean validation) | Tiếng Anh | `CreateCategoryRequest.java:8-9` |
| Message lỗi nghiệp vụ | **Không nhất quán** — follow file hiện tại | `ProductService.java:84` EN vs `AuthService.java:84` VI |

### 2.5 Tiền tệ

```java
// SAI
double total = price * quantity;

// ĐÚNG
BigDecimal total = price.multiply(BigDecimal.valueOf(quantity));
// so sánh
if (price.compareTo(BigDecimal.ZERO) < 0) { ... }
```

## 3. AFTER EDIT

### 3.1 Validate theo phạm vi

> Không bỏ validation. Nhưng cũng **không** chạy toàn bộ khi 1 check đã đủ.

| Thay đổi | Chạy |
|---|---|
| Java bất kỳ | `.\mvnw.cmd -B -o test-compile` |
| Java + SQL Server đang chạy | `.\mvnw.cmd test` |
| TS/TSX bất kỳ | `npm run typecheck` |
| Component/route | `npm run build` |
| Hook/effect | `npm run lint` |
| Migration | Chạy app thật, xem Flyway log |

Nếu Docker daemon **không** chạy ⇒ ghi `NOT VERIFIED: <lý do>`, **không** ghi PASS.
Xem `AI_CURRENT_STATE.md` mục 2.4.

### 3.2 Kiểm tra diff

```powershell
git diff                    # đọc từng dòng
git diff --stat
git status --short          # KHÔNG được có file .java/.ts/.tsx ngoài phạm vi task
```

> `PROMPT_TEMPLATE_AI_DOCS.md` mục 8: xác nhận chỉ file `.md` thay đổi khi làm việc tài liệu.

### 3.3 Kiểm tra ranh giới bảo mật

Nếu task chạm auth, cart, order, checkout:

```text
□ Endpoint mới đã khai báo trong SecurityConfig chưa?
□ Có endpoint nào bị denyAll() oan không? (KI-02 từng là ví dụ thật)
□ Có input mới cần validate không?
□ Có dữ liệu nhạy cảm lọt ra DTO không?
□ Exception mới đã có handler + status đúng không?
□ Test đã cover cả nhánh 401/403/404/409 chưa?
□ Có ownership check không? (KI-01 từng thiếu)
```

### 3.4 Cập nhật tài liệu

| Loại thay đổi | File cần cập nhật |
|---|---|
| Minor (typo, CSS, đổi tên biến nội bộ) | Không cần docs kiến trúc |
| Functional (thêm/sửa endpoint, rule) | `AI_RULES.md`, `AI_DOMAIN_RULES.md`, `AI_SECURITY.md` (nếu liên quan auth), `AI_CHANGELOG.md` |
| Architectural (đổi tầng, dependency, package) | `AI_ARCHITECTURE.md`, `AI_CURRENT_STATE.md`, `AI_CHANGELOG.md` |
| Database (migration mới) | `AI_DATABASE.md`, `DATABASE.md`, `AI_CHANGELOG.md` |
| Security (matcher, secret, CSRF) | `AI_SECURITY.md`, `SECURITY.md`, `AI_CHANGELOG.md` |

### 3.5 Báo cáo VERIFIED vs NOT VERIFIED

Báo cáo phải tách rõ:

```text
VERIFIED:
- ./mvnw.cmd -B -o test-compile → BUILD SUCCESS
- npm run typecheck → exit 0
- npm run build → exit 0

NOT VERIFIED:
- ./mvnw.cmd test → Docker daemon không chạy (docker ps: failed to connect)
  ⇒ 176 integration test CHƯA được chạy
- Thay đổi cần SQL Server thật → chưa kiểm chứng runtime
```

> `nguyen-tac-lam-viec-dai.md` mục 2: **không báo PASS cho cài đặt chưa chạy**.

## 4. Checklist hoàn tất task

```text
□ Đọc AI_CURRENT_STATE.md trước
□ Grep caller/callee, không đoán
□ Kiểm tra migration version kế tiếp
□ Thay đổi nhỏ nhất, giữ hành vi
□ Đọc git diff từng dòng
□ Chạy validation theo phạm vi
□ Kiểm tra ranh giới bảo mật (nếu chạm auth/order/cart)
□ Không file ngoài phạm vi bị đụng
□ Cập nhật docs/AI_* bị ảnh hưởng
□ Ghi entry vào docs/AI_CHANGELOG.md
□ Báo cáo tách VERIFIED / NOT VERIFIED
□ Cập nhật AI_CURRENT_STATE.md nếu trạng thái đổi
```

## 5. Khi KHÔNG chắc

| Tình huống | Hành động |
|---|---|
| Không tìm thấy hành vi mong đợi | Đọc kỹ hơn, **không** thêm abstraction đoán |
| Test fail | Sửa code **hoặc** hiểu vì sao test sai — quyết định rõ, đừng xoá test |
| Tài liệu mâu thuẫn code | **Code thắng**. Sửa tài liệu. |
| Business rule mơ hồ | Hỏi maintainer. Ghi vào `AI_CURRENT_STATE.md` mục 8 |
| Cần chạm nhiều module | Chia nhỏ, làm từng phần, validate từng phần |

> `nguyen-tac-lam-viec-dai.md` mục 4: nếu yêu cầu chưa rõ hoặc giả định có thể sai ⇒ **hỏi lại**.
