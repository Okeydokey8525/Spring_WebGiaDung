# DEPLOYMENT

> **Hiện trạng: dự án CHƯA có quy trình triển khai.**
> Tài liệu này mô tả đúng những gì đang tồn tại và những gì cần làm.
> Mọi mục chưa xác minh được đều được đánh dấu rõ.

## 1. Hạ tầng hiện có

| Thành phần | Tồn tại? | Bằng chứng |
|---|---|---|
| File `Dockerfile` (ứng dụng) | ❌ **KHÔNG** | Tìm toàn repo: 0 file |
| `docker-compose.yml` (ứng dụng) | ❌ **KHÔNG** | Chỉ có 1 file cho SQL Server |
| `Jenkinsfile` | ❌ **KHÔNG** | — |
| Thư mục `.github/workflows` | ❌ **KHÔNG** | `.github/` không tồn tại |
| Kịch bản triển khai | ❌ **KHÔNG** | — |
| Cấu hình nginx / reverse proxy | ❌ **KHÔNG** | — |
| Kiểm thử tự động (CI) | ❌ **KHÔNG** | — |
| Nhật ký tập trung / giám sát | ❌ **KHÔNG** | Chỉ có Actuator `/health` |
| Hạ tầng dạng mã (Terraform…) | ❌ **KHÔNG** | — |

### 1.1 Những gì **có** thật

| Tệp | Vai trò |
|---|---|
| `infrastructure/docker-compose.yml` | Chạy **SQL Server 2022**. Chỉ 1 dịch vụ. Không có backend, không có frontend |
| `infrastructure/bootstrap.ps1` | Tạo database + 2 tài khoản SQL (chạy 1 lần) |
| `run-all.ps1` | Chạy cả 2 tiến trình ở máy phát triển |
| `run-api.ps1` / `run-web.ps1` | Chạy từng tiến trình |
| `homestore-api/pom.xml` | Định nghĩa cách đóng gói backend |
| `homestore-web/package.json` | Định nghĩa cách đóng gói frontend |

**Kết luận:** toàn bộ triển khai hiện tại là **chạy trên máy phát triển**. Không có đường dẫn
nào đưa lên máy chủ khác.

## 2. Đóng gói

### 2.1 Backend

```powershell
cd homestore-api
.\mvnw.cmd -B -o clean package -DskipTests
```

Kết quả: `homestore-api/target/homestore-api-0.0.1-SNAPSHOT.jar`

Chạy:

```powershell
java -jar target\homestore-api-0.0.1-SNAPSHOT.jar
```

> **Chưa kiểm chứng:** việc đóng gói với `-DskipTests` **được** coi là hợp lệ vì test
> cần SQL Server. Chưa từng chạy `package`.
> Xem mục "Điều chưa xác minh".

### 2.2 Frontend

```powershell
cd homestore-web
npm run build
npm run start
```

| Cấu hình trong `next.config.ts` | Hệ quả |
|---|---|
| **Không** có `output: 'standalone'` | Phải triển khai kèm `node_modules` |
| **Không** có `output: 'export'` | **Không** thể đóng gói thành trang tĩnh |
| **Không** có `images.remotePatterns` | Chưa cấu hình tối ưu ảnh từ tên miền khác |
| **Không** có `headers()` | Không đặt được header bảo mật từ phía Next |

**Không** thể xuất bản tĩnh vì có Server Component gọi API (`app/(storefront)/products/page.tsx`).
Phải có tiến trình Node.js chạy.

## 3. Môi trường

### 3.1 Backend

| Tên | Bắt buộc | Mặc định | Mục đích |
|---|---|---|---|
| `SERVER_PORT` | Không | `18080` | Cổng HTTP |
| `DB_URL` | Không | `jdbc:sqlserver://localhost:1433;databaseName=HomeStoreDb;encrypt=true;trustServerCertificate=true` | Kết nối cơ sở dữ liệu |
| `DB_USERNAME` | Không | `homestore_app` | Tài khoản chạy |
| `DB_PASSWORD` | **✅** | *(không có)* | Mật khẩu tài khoản chạy |
| `MIGRATION_DB_URL` | Không | fallback về `DB_URL` | Kết nối cho Flyway |
| `MIGRATION_DB_USERNAME` | **✅** | *(không có)* | Tài khoản migration |
| `MIGRATION_DB_PASSWORD` | **✅** | *(không có)* | Mật khẩu migration |
| `MEDIA_DIRECTORY` | Không | `uploads` (trong thư mục chạy API) | Nơi lưu ảnh món; sao lưu cùng database |

Nguồn: `homestore-api/src/main/resources/application.yaml:1-29`

> **Không có** file cấu hình theo môi trường. Mọi khác biệt giữa phát triển và thật đều phải
> đến từ biến môi trường.
>
> Tài liệu cũ `docs/backend-architecture.md:71` nói có `local`/`test`/`production` —
> **chưa hiện thực**.

### 3.2 Frontend

| Tên | Bắt buộc | Mặc định | Mục đích |
|---|---|---|---|
| `HOMESTORE_API_ORIGIN` | Không | `http://localhost:18080` | Địa chỉ máy chủ API |
| `HOMESTORE_SITE_URL` | Khi đưa lên mạng | Trống | Địa chỉ thật của web, ví dụ `https://ten-mien.vn`. Đặt **trước khi build**. Trống thì `robots.txt` chặn hết và mọi trang là `noindex` |

> Banner, bài hẹn ngày và đợt giảm giá tính ngày theo đồng hồ máy chủ. Máy chủ phải chạy giờ Việt Nam
> (`TZ=Asia/Ho_Chi_Minh`) cho cả API và web, nếu không đợt giảm giá bắt đầu và kết thúc lệch 7 tiếng.

Nguồn: `homestore-web/.env.example:1`

> ⚠️ Có một biến `NEXT_PUBLIC_API_BASE_URL` trong `src/lib/config/index.ts:2` với giá trị mặc
> định sai (`http://localhost:8080`) — nhưng **không nơi nào dùng** và không có trong
> `.env.example`. Đây là cấu hình chết, **không** cần đặt.

### 3.3 Quy trình đổi cấu hình khi triển khai

| Nếu đổi | Phải sửa |
|---|---|
| Cổng backend | `SERVER_PORT` + `HOMESTORE_API_ORIGIN` |
| Địa chỉ SQL Server | `DB_URL` + `MIGRATION_DB_URL` |
| Tên database | `DB_URL` + `MIGRATION_DB_URL` |
| Tài khoản SQL | `DB_USERNAME` + `MIGRATION_DB_USERNAME` |

> **Sai sót thường gặp:** đổi cổng backend nhưng quên `HOMESTORE_API_ORIGIN` ⇒ frontend
> vẫn gọi cổng cũ. Hoặc đổi `DB_URL` nhưng quên `MIGRATION_DB_URL` ⇒ ứng dụng vẫn chạy
> migration trên database cũ.

## 4. Quy trình migration khi triển khai

### 4.1 Hiện tại: ứng dụng tự chạy migration

Khi khởi động, ứng dụng tự chạy Flyway:

```yaml
# application.yaml:16-24
flyway:
  enabled: true
  clean-disabled: true        # không cho xoá sạch
  baseline-on-migrate: false
  validate-migration-naming: true
```

**Hệ quả:** môi trường nào khởi động ứng dụng lần đầu thì database đó sẽ được nâng cấp
schema — **kể cả môi trường thật**.

### 4.2 Rủi ro đã biết

Tài liệu `docs/database-migrations.md:47` khuyến nghị ở môi trường thật nên để quy trình
triển khai chạy migration, **không** để ứng dụng tự chạy.

Nhưng hiện **không có** quy trình triển khai nào. Và ứng dụng lại cần
`MIGRATION_DB_USERNAME` / `MIGRATION_DB_PASSWORD` (tài khoản có quyền đổi cấu trúc bảng)
để khởi động được.

⇒ Nếu triển khai nguyên trạng, ứng dụng ở môi trường thật sẽ **giữ quyền đổi cấu trúc bảng**.
Nếu ứng dụng bị xâm nhập, kẻ tấn công có thể sửa hoặc xoá bảng.

**Mức độ:** rủi ro kiến trúc — **CHƯA được xử lý**.

### 4.3 Hướng khắc phục

```text
1. Tách bước chạy migration khỏi ứng dụng:
   spring.flyway.enabled=false ở môi trường thật

2. Chạy migration bằng Flyway CLI trong quy trình triển khai,
   dùng tài khoản homestore_migrator

3. Cấp cho ứng dụng chỉ tài khoản homestore_app (quyền đọc/ghi dữ liệu)

4. Ứng dụng khởi động không cần MIGRATION_DB_USERNAME/PASSWORD
```

Chưa thực hiện. Cần quyết định của maintainer (xem [`AI_CURRENT_STATE.md`](AI_CURRENT_STATE.md) câu hỏi Q8).

## 5. Checklist môi trường thật

```text
□ SQL Server
  □ KHÔNG chạy trong Docker của máy phát triển
  □ Cấu hình sao lưu định kỳ
  □ Tài khoản homestore_app chỉ có quyền đọc/ghi dữ liệu
  □ Tài khoản homestore_migrator chỉ dùng khi triển khai
  □ trustServerCertificate=false (kiểm tra chứng thư máy chủ)
  □ Mật khẩu đạt yêu cầu: >= 16 ký tự, hoa + thường + số

□ Backend
  □ Tách migration khỏi ứng dụng (xem mục 4.3)
  □ Truyền biến môi trường qua kho bí mật, KHÔNG ghi trong tệp
  □ Đặt cookie Secure + SameSite
  □ Chạy API với -Duser.timezone=Asia/Ho_Chi_Minh (bảng số liệu và giờ đặt đơn theo đồng hồ máy chủ)
  □ Thêm header bảo mật
  □ Thêm giới hạn tần suất gọi
  □ Đặt ADMIN_EMAIL, ADMIN_PASSWORD mới (mật khẩu cũ còn trong lịch sử Git)
  □ Bật READ_COMMITTED_SNAPSHOT cho database
  □ Bật ghi nhật ký có cấu trúc
  □ Chạy trên dịch vụ có quản lý (systemd, container, service)

□ Frontend
  □ HOMESTORE_API_ORIGIN trỏ đúng
  □ Next.js chạy sau reverse proxy có HTTPS
  □ Cache header tĩnh cho /_next/static

□ Bảo mật
  □ KHÔNG còn secret nào trong mã nguồn
  □ Đã đổi mật khẩu mọi tài khoản mặc định
  □ KHÔNG còn tài khoản quản trị dùng email cá nhân
  □ Rà soát cổng mở ra ngoài (chỉ 80/443)

□ Quy trình
  □ CI chạy kiểm thử + lint trước khi triển khai
  □ Có cách quay lui (rollback)
```

## 6. Rủi ro khi triển khai nguyên trạng

| # | Rủi ro | Mức | Ghi chú |
|---|---|---|---|
| 1 | Mật khẩu quản trị cũ còn trong lịch sử Git | **Cao** | Đặt `ADMIN_PASSWORD` mới, mạnh, trước lần chạy đầu |
| 2 | ~~Email cá nhân tự lên quyền~~ | — | Đã sửa 2026-12-23 |
| 3 | ~~Tra cứu đơn hàng lộ thông tin cá nhân~~ | — | Đã sửa 2026-12-23; còn thiếu giới hạn số lần thử (KI-27) |
| 4 | Không giới hạn tần suất gọi | Trung bình | Có thể bị nghi phạm |
| 5 | Ứng dụng giữ quyền đổi cấu trúc bảng | Trung bình | Xem mục 4.2 |
| 6 | Cookie không có `Secure`/`SameSite` | Trung bình | Phiên đăng nhập có thể bị chặn |
| 7 | Không có header bảo mật | Thấp | Xem mục 8 của `SECURITY.md` |
| 8 | Không sao lưu | Cao | Mất dữ liệu nếu có sự cố |
| 9 | Không có giám sát / nhật ký tập trung | Trung bình | Không phát hiện được sự cố sớm |
| 10 | Không có CI | Trung bình | Sửa lỗi có thể lọt lên môi trường thật |
| 11 | `trustServerCertificate=true` | Trung bình | Chỉ nên dùng khi phát triển |
| 12 | Không sao lưu mã nguồn trước khi triển khai | Thấp | Không có nhánh dự phòng |

## 7. Nợ kỹ thuật liên quan đến triển khai

| # | Vấn đề | Tác động khi triển khai |
|---|---|---|
| 1 | `next.config.ts` không có `output: 'standalone'` | Phải cài đặt `node_modules` đầy đủ trên máy chủ |
| 2 | `next/font/google` tải font lúc build | **Build cần mạng**. Máy chủ build cô lập sẽ thất bại nếu không có cache |
| 3 | Không có `health` endpoint chi tiết | Chỉ có `/actuator/health`. Đủ cho kiểm tra sống/tức vì |
| 4 | Không có Actuator endpoint giám sát khác | Cần thêm `metrics` nếu muốn theo dõi |
| 5 | Ứng dụng tự chạy migration | Mỗi lần triển khai đều đổi schema — cần kiểm soát |
| 6 | Chưa có container image | Phải cài đặt Java + Node thủ công trên máy chủ |

## 8. Điều chưa xác minh

> Những mục dưới đây **không** được khẳng định là đúng vì không có bằng chứng thực tế.

| # | Điều cần xác minh | Vì sao chưa xác minh | Cách xác minh |
|---|---|---|---|
| 1 | `mvnw.cmd package` tạo được tệp `.jar` chạy được | Chỉ chạy `test-compile`; đóng gói cần bỏ qua test | Chạy `.\mvnw.cmd -B -o clean package -DskipTests` rồi `java -jar` |
| 2 | Ứng dụng chạy được ngoài Docker | Chỉ thử trên máy phát triển với SQL Server trong Docker | Đổi `DB_URL` sang SQL Server ngoài Docker và khởi động |
| 3 | Frontend build và chạy được trên máy chủ Linux | Môi trường audit là Windows | Build trên Linux |
| 4 | Hiệu năng khi có dữ liệu lớn | Chưa có dữ liệu thật | Nạp vài nghìn sản phẩm, đo thời gian phản hồi |
| 5 | Hành vi khi SQL Server mất kết nối | Chưa thử | Dừng SQL Server giữa chừng rồi gọi API |
| 6 | Kích thước tệp `.jar` | Chưa đóng gói | Xem sau khi `package` |
| 7 | Thời gian chạy migration trên database có nhiều dữ liệu | Mới chạy trên database trống | Đo khi có dữ liệu thật |
| 8 | Có nên đặt SQL Server cùng máy chủ với ứng dụng không | Chưa có quyết định | Cần maintainer quyết định |
| 9 | Chi phí hạ tầng | Không có thông tin | Cần thông tin từ maintainer |
| 10 | Quy trình phát hành cụ thể (lịch, người phụ trách) | Chưa có tài liệu | Cần maintainer cung cấp |

## 9. Đề xuất lộ trình — chưa thực hiện

> **Đây là khuyến nghị, không phải kế hoạch đã thống nhất.**

### Giai đoạn 1 — Đủ để triển khai nội bộ

```text
□ Giới hạn số lần đăng nhập, tra cứu đơn, đặt hàng (KI-27)
□ Đặt cookie Secure + SameSite
□ Tách migration khỏi ứng dụng
□ Tạo Dockerfile cho backend và frontend
□ docker-compose cho toàn bộ ứng dụng
□ Thiết lập sao lưu SQL Server
```

### Giai đoạn 2 — Đủ để chịu tải thật

```text
□ CI: chạy test backend + lint + typecheck
□ Tài khoản SQL chỉ có quyền cần thiết
□ Giới hạn tần suất gọi
□ Header bảo mật
□ Giám sát: /actuator/metrics
□ Nhật ký có cấu trúc + tập trung hóa
□ Cải thiện hiệu năng (KI-12)
```

### Giai đoạn 3 — Đủ để mở rộng

```text
□ Nhiều môi trường: tách profile cấu hình
□ Chạy migration bằng pipeline, không chạy từ ứng dụng
□ Theo dõi độ trễ và lỗi
□ Kế hoạch quay lui (rollback)
□ Cân nhắc cache tầng cho danh mục
```
