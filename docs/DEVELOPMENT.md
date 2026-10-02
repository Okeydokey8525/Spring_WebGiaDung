# DEVELOPMENT

> Cài đặt, chạy, kiểm tra. Mọi kết quả test trong tài liệu này là **đo thật** trong phiên audit 2026-10-02.

## 1. Yêu cầu môi trường

| Công cụ | Phiên bản | Bắt buộc | Ghi chú |
|---|---|---|---|
| **JDK** | **17** | ✅ | `java -version` phải ra 17. Backend **không** chạy được với JDK khác |
| **Node.js** | 18+ | ✅ | Đo được: v24.18.0 hoạt động tốt |
| **npm** | kèm Node | ✅ | Đo được: 11.16.0 |
| **Docker Desktop** | bất kỳ | ✅ | Chỉ để chạy SQL Server. Đo được CLI 29.6.2 |
| **Maven** | — | ❌ | Dùng `mvnw.cmd` có sẵn trong `homestore-api/` |

```powershell
java -version     # phải ra openjdk version "17..."
node --version    # >= 18
docker --version
```

> **Docker daemon phải chạy**, không chỉ có CLI. Kiểm tra bằng `docker ps`.
> Nếu báo *"failed to connect to the docker API"* thì mở Docker Desktop và chờ.

## 2. Cài đặt lần đầu

### 2.1 Backend — không cần cài dependency thủ công

```powershell
cd homestore-api
.\mvnw.cmd -B -o test-compile    # tải + compile, lần đầu sẽ mất vài phút
```

Cần **JDK 17** và **mạng** (lần đầu phải tải dependency từ Maven Central).

### 2.2 Frontend

```powershell
cd homestore-web
npm install
```

Cần mạng. Lưu ý: `next/font/google` tải font lúc build ⇒ **build cần mạng** nếu cache font chưa có.

### 2.3 Database — 2 bước, đều bắt buộc

```powershell
# Bước 1: tạo file .env
cd infrastructure
Copy-Item .env.example .env

# Sửa .env — thay MỌI dòng CHANGE_ME bằng mật khẩu thật của bạn
#   MSSQL_SA_PASSWORD          >= 8 ký tự (yêu cầu của SQL Server)
#   DB_PASSWORD                >= 16 ký tự, có hoa + thường + số
#   MIGRATION_DB_PASSWORD      >= 16 ký tự, có hoa + thường + số
```

> Charset được `bootstrap.ps1` chấp nhận: `A-Z a-z 0-9 ! # % * + , - . : = ? @ ^ _`
> Chi tiết: [`../infrastructure/BOOTSTRAP.md`](../infrastructure/BOOTSTRAP.md)

```powershell
# Bước 2: khởi động SQL Server
docker compose up -d
```

```powershell
# Bước 3: TẠO DATABASE + 2 LOGIN  ← BƯỚC NÀY THƯỜNG BỊ BỎ QUA
.\bootstrap.ps1
```

> ⚠️ **`docker compose up -d` KHÔNG tạo database cho bạn.** Script chỉ chạy SQL Server.
> Không chạy `bootstrap.ps1` thì app sẽ không kết nối được (thiếu `HomeStoreDb` và 2 login).
> `infrastructure/README.md` **không** nhắc bước này — đó là lý do nhiều người kẹt.

Script sẽ:

1. Đọc `infrastructure/.env` (tên biến: `MSSQL_SA_PASSWORD`, `DB_USERNAME`, `DB_PASSWORD`,
   `MIGRATION_DB_USERNAME`, `MIGRATION_DB_PASSWORD`)
2. Chờ SQL Server sẵn sàng (tối đa 120 giây)
3. Tạo database `HomeStoreDb`
4. Tạo 2 login `homestore_app` (chỉ DML) và `homestore_migrator` (DDL)
5. Gán quyền tối thiểu

Mật khẩu login **đã có** sẽ **không** bị ghi đè khi chạy lại.

### 2.4 Database đã có sẵn

```powershell
cd infrastructure
docker compose start      # start container đã tồn tại
# KHÔNG cần chạy lại bootstrap.ps1
```

> ⚠️ **KHÔNG** dùng `docker compose down -v` trừ khi cố ý xoá sạch database.
> Lệnh đó xoá named volume `homestore_sqlserver_data`.

## 3. Chạy dự án

### 3.1 3 bước

```powershell
# Terminal 1 — SQL Server
cd infrastructure
docker compose up -d
.\bootstrap.ps1        # chỉ lần đầu

# Terminal 2 — Backend
.\run-api.ps1          # nạp infrastructure/.env rồi chạy mvnw.cmd spring-boot:run

# Terminal 3 — Frontend
cd homestore-web
npm.cmd run dev
```

| Service | Địa chỉ |
|---|---|
| Frontend | http://localhost:3000 |
| Backend API | http://localhost:18080 |
| Health check | http://localhost:18080/actuator/health |

### 3.2 Hoặc chạy cả 2 tiến trình

```powershell
.\run-all.ps1
```

Script này mở 2 cửa sổ PowerShell mới (một cho API, một cho web).

### 3.3 Lần chạy đầu tiên

Ứng dụng sẽ:

1. Chạy Flyway migration **V1 → V13** tự động (vài giây)
2. Tạo 2 tài khoản: `admin@homestore.vn` và một tài khoản có sẵn (xem
   [`AI_SECURITY.md`](AI_SECURITY.md) mục 5.1)

> ⚠️ **Mật khẩu admin được ghi đè mỗi lần khởi động.** Xem KI-03.
> ⚠️ Cần biết `MIGRATION_DB_USERNAME` / `MIGRATION_DB_PASSWORD` phải có trong `.env`,
> nếu không app **không khởi động** (không có giá trị mặc định — chủ ý để fail sớm).

## 4. Bảng profile

| Profile | Cách bật | Dùng khi |
|---|---|---|
| *(mặc định)* | Không cần làm gì | Local dev |

**Không có** file profile nào khác. `application.yaml` là file config duy nhất trong
`src/main/resources/`. `docs/backend-architecture.md:71` nói có `local`/`test`/`production`
— **chưa hiện thực**.

## 5. Biến môi trường

### 5.1 Backend — `infrastructure/.env`

| Tên | Bắt buộc | Mặc định | Dùng cho |
|---|---|---|---|
| `SERVER_PORT` | Không | `18080` | Port HTTP |
| `DB_URL` | Không | `jdbc:sqlserver://localhost:1433;databaseName=HomeStoreDb;encrypt=true;trustServerCertificate=true` | Kết nối runtime |
| `DB_USERNAME` | Không | `homestore_app` | Tài khoản runtime |
| `DB_PASSWORD` | **✅** | *(không có)* | Mật khẩu runtime |
| `MIGRATION_DB_URL` | Không | fallback về `DB_URL` | Kết nối Flyway |
| `MIGRATION_DB_USERNAME` | **✅** | *(không có)* | Tài khoản migration |
| `MIGRATION_DB_PASSWORD` | **✅** | *(không có)* | Mật khẩu migration |
| `MSSQL_SA_PASSWORD` | ✅ (chỉ lúc bootstrap) | *(không có)* | Mật khẩu `sa` của SQL Server |

Nguồn: `application.yaml:1-29`, `infrastructure/.env.example`.

> **Ghi chú:** `DB_PASSWORD` có default cho username nhưng **không** cho password, và
> `MIGRATION_DB_USERNAME`/`PASSWORD` **không có** default nào. Thiếu biến ⇒ app fail ngay
> lúc khởi động với lỗi không dễ hiểu. Nếu gặp lỗi datasource, kiểm tra `.env` trước.

### 5.2 Frontend — `homestore-web/.env.local`

| Tên | Bắt buộc | Mặc định | Dùng cho |
|---|---|---|---|
| `HOMESTORE_API_ORIGIN` | Không | `http://localhost:18080` | Đích gọi API từ server |

Nguồn: `homestore-web/.env.example:1`, `next.config.ts:4`, `src/lib/auth/server.ts:7`.

> Chỉ cần đổi nếu backend chạy ở cổng khác. Không có secret nào ở frontend.

> ⚠️ Có một biến **`NEXT_PUBLIC_API_BASE_URL`** trong `src/lib/config/index.ts:2` với giá trị mặc
> định sai (`http://localhost:8080`) — nhưng **không file nào import nó**, và nó không có trong
> `.env.example`. Có thể xoá. Sửa nó **không** làm gì thay đổi.

## 6. Lệnh build / test

### 6.1 Backend

```powershell
cd homestore-api

.\mvnw.cmd -B -o test-compile     # compile main + test, KHÔNG cần DB
.\mvnw.cmd -B test-compile        # bỏ -o nếu cần tải dependency mới
.\mvnw.cmd test                   # chạy 176 test — CẦN SQL Server đang chạy
.\mvnw.cmd spring-boot:run        # chạy app (tương đương .\run-api.ps1)
.\mvnw.cmd clean                  # xoá target/
```

### 6.2 Frontend

```powershell
cd homestore-web

npm run dev                # dev server, port 3000
npm run build              # production build
npm run start              # chạy bản build (cần build trước)
npm run typecheck          # tsc --noEmit
npm run lint               # eslint — ĐANG FAIL, xem bảng dưới
npm run format             # prettier --write .
npm run format:check       # prettier --check .
```

Không có `npm test` — **frontend không có test nào**.

## 7. Kết quả đo thật

> Đo ngày **2026-10-02**. Môi trường: Windows, JDK 17.0.19, Node v24.18.0, npm 11.16.0,
> Docker CLI 29.6.2 (**daemon không chạy**).

| Lệnh | Kết quả | Ghi chú |
|---|---|---|
| `.\mvnw.cmd -B -o test-compile` | ✅ **BUILD SUCCESS** (exit 0) | Chạy offline |
| `npm run typecheck` | ✅ **PASS** (exit 0) | Không output |
| `npm run build` | ✅ **PASS** (exit 0) | 38 route build thành công |
| `npm run lint` | ❌ **FAIL** (exit 1) | **10 errors, 5 warnings** |
| `npm run format:check` | ⚠️ **CHƯA CHẠY** | — |
| `.\mvnw.cmd test` | ⚠️ **CHƯA CHẠY** | Docker daemon không chạy |

### 7.1 Vì sao chưa chạy được 176 test backend

```text
$ docker ps
failed to connect to the docker API at npipe:////./pipe/dockerDesktopLinuxEngine;
check if the path is correct and if the daemon is running
```

Mọi test đều là `@SpringBootTest` không mock database:

| Mục | Kết quả |
|---|---|
| Tổng test | **176** trong **14** file |
| Framework | 100% `@SpringBootTest` + MockMvc |
| `@Disabled` | 0 |
| H2 / Testcontainers | **KHÔNG có** |
| `src/test/resources` | **KHÔNG có** |
| Profile test riêng | **KHÔNG có** |

Nghĩa là: **không có cách nào chạy test mà không cần SQL Server thật.**

### 7.2 15 lỗi lint

**10 errors** — cùng rule `react-hooks/set-state-in-effect`:

| File | Dòng |
|---|---|
| `src/components/layout/search-autocomplete.tsx` | 50 |
| `src/features/account/components/customer-address-manager.tsx` | 40 |
| `src/features/admin/banners/components/admin-banners-table.tsx` | 84 |
| `src/features/admin/banners/components/admin-homepage-sections-manager.tsx` | 62 |
| `src/features/admin/orders/components/admin-order-detail-container.tsx` | 36 |
| `src/features/admin/payments/components/admin-payments-manager.tsx` | 46 |
| `src/features/admin/attributes/components/admin-attributes-table.tsx` | 46 |
| `src/features/admin/taxonomy/components/admin-categories-table.tsx` | 41 |
| `src/features/admin/taxonomy/components/admin-brands-table.tsx` | 36 |
| `src/features/wishlist/context/wishlist-context.tsx` | 28 |

**5 warnings** — `@typescript-eslint/no-unused-vars`:

| File | Dòng |
|---|---|
| `src/features/admin/inventory/components/admin-inventory-table.tsx` | 20 (`adjustDelta`, `setAdjustDelta`) |
| `src/features/admin/products/components/admin-product-editor-container.tsx` | 55 (`setCostPrice`) |
| `src/features/admin/products/data/admin-product-api.ts` | 6 (`ADMIN_MEDIA_ROOT`) |
| `src/features/catalog/components/catalog-filters.tsx` | 4 (`CatalogCategoryKey`) |
| nhóm admin products | thêm 1 warning |

> **Sửa nhanh 2 lỗi đầu:** đọc `localStorage` trong `useEffect` là pattern sai.
> Nên khởi tạo bằng lazy initializer: `useState(() => JSON.parse(localStorage.getItem(k) ?? '[]'))`.

### 7.3 Route build thành công

Output `npm run build` cho thấy 38 route, trong đó:

| Ký hiệu | Nghĩa | Số lượng |
|---|---|---|
| `○` Static | Prerender lúc build | phần lớn trang admin |
| `●` SSG | Có `generateStaticParams` | `/admin/categories/[key]` → 10 path |
| `ƒ` Dynamic | Render mỗi request | `/cart`, `/checkout`, `/login`, `/products/[slug]`, `/orders/[orderNumber]` |

## 8. Đóng gói

### 8.1 Backend

```powershell
cd homestore-api
.\mvnw.cmd -B -o clean package -DskipTests
# → homestore-api/target/homestore-api-0.0.1-SNAPSHOT.jar
```

Chạy:

```powershell
java -jar target\homestore-api-0.0.1-SNAPSHOT.jar
```

Phải có 5 biến môi trường ở mục 5.1.

### 8.2 Frontend

```powershell
cd homestore-web
npm run build
npm run start
```

> `next.config.ts` **không** có `output: 'standalone'` ⇒ phải deploy kèm `node_modules`.
> Cũng không có `output: 'export'` ⇒ **không** thể build thành static site (cần server vì có
> Server Component gọi API).

## 9. Bảng xử lý sự cố

| Triệu chứng | Nguyên nhân | Cách sửa |
|---|---|---|
| `Login failed for user 'homestore_app'` | Chưa chạy `bootstrap.ps1` | `cd infrastructure; .\bootstrap.ps1` |
| `Cannot open database "HomeStoreDb"` | Database chưa tạo | Như trên |
| `The instance of driver class ... cannot be found` | Thiếu `mssql-jdbc` | Chạy lại `.\mvnw.cmd -B test-compile` **không** dùng `-o` |
| `Failed to configure a DataSource: 'url' attribute is not specified` | Thiếu `DB_PASSWORD` trong `.env` | Thêm vào `infrastructure/.env` |
| `FlywayException: No password configured for user` | Thiếu `MIGRATION_DB_PASSWORD` | Thêm vào `.env`. App fail sớm — có chủ ý |
| `Port 18080 was already in use` | Backend đang chạy | Tắt process cũ, hoặc đặt `SERVER_PORT` khác **và** sửa `HOMESTORE_API_ORIGIN` |
| Trang admin báo 403 | Chưa đăng nhập, hoặc tài khoản không có role `ADMIN` | Đăng nhập tài khoản admin |
| Sửa profile / đổi mật khẩu báo lỗi | **Bug KI-02** — endpoint bị `denyAll()` chặn | Xem [`AI_SECURITY.md`](AI_SECURITY.md) mục 2.1 |
| `docker compose up` không tạo DB | Đúng — compose chỉ chạy SQL Server | Chạy thêm `.\bootstrap.ps1` |
| Test fail với lỗi kết nối DB | Docker daemon chưa chạy | `docker ps` phải ra danh sách |
| `npm run build` lỗi font | `next/font/google` cần mạng | Kết nối mạng hoặc chạy lại khi có mạng |
| Trang `/products` hiện sản phẩm giả | Database rỗng, fallback fixture | Nhập sản phẩm qua `/admin/products` |
| Sửa migration không có tác dụng | Flyway đã tính checksum | **Sửa file `V<n>` cũ không bao giờ có tác dụng.** Tạo `V14` |
| `docker compose down -v` xoá mất dữ liệu | `-v` xoá named volume | Chỉ dùng `down` (không `-v`) |

## 10. Checklist trước khi commit

```text
□ Chạy typecheck và lint ở frontend
□ Chạy test-compile ở backend
□ Nếu đụng schema: viết migration V<n+1>, KHÔNG sửa file cũ
□ Nếu thêm endpoint: khai báo trong SecurityConfig + có test
□ Nếu đụng security: cập nhật docs/SECURITY.md
□ Nếu đụng nghiệp vụ: cập nhật docs/DOMAIN.md
□ Kiểm tra git status: không có file ngoài phạm vi task
□ Không commit .env, không commit secret
□ Cập nhật docs/AI_CURRENT_STATE.md nếu trạng thái đổi
□ Ghi entry vào docs/AI_CHANGELOG.md
```

Chi tiết quy trình: [`AI_WORKFLOW.md`](AI_WORKFLOW.md).
