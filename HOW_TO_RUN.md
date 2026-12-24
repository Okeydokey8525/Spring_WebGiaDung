# Hướng Dẫn Vận Hành & Khởi Chạy Hệ Thống HomeStore E-Commerce

Tài liệu này cung cấp hướng dẫn toàn diện để cài đặt, khởi chạy, kiểm thử và sử dụng toàn bộ hệ thống **HomeStore E-Commerce Platform** (Website Bán Hàng Đồ Gia Dụng Cao Cấp).

---

## 1. Kiến Trúc Tổng Thể (System Architecture)

Hệ thống được xây dựng theo kiến trúc hiện đại, phân tách rõ ràng giữa Frontend, Backend và Database:

- **Frontend (`homestore-web`)**: Next.js 16.3 (Turbopack, App Router, React 19, TypeScript, Tailwind CSS).
- **Backend API (`homestore-api`)**: Spring Boot 4.1.0 (Java 17, Spring Security với CSRF & Cookie-based Session, Spring Data JPA, Jakarta Validation).
- **Database (`infrastructure`)**: Microsoft SQL Server 2022 chạy qua Docker Compose, quản lý cấu trúc dữ liệu tự động bằng Flyway Migrations (V1 đến V14).

---

## 2. Yêu Cầu Môi Trường (Prerequisites)

- **Docker & Docker Compose** (để chạy cơ sở dữ liệu SQL Server)
- **Java Development Kit (JDK) 17+** (để chạy Spring Boot API)
- **Node.js 18+** & **npm** (để chạy ứng dụng Next.js)

---

## 3. Hướng Dẫn Khởi Chạy Từng Bước (Step-by-Step Guide)

### Bước 1: Khởi động Cơ sở dữ liệu SQL Server

1. Mở terminal và di chuyển vào thư mục `infrastructure`:

   ```bash
   cd infrastructure
   ```

2. Nếu chưa có file `.env`, sao chép từ `.env.example` rồi thay mọi `CHANGE_ME`, điền `ADMIN_EMAIL` và `ADMIN_PASSWORD` (ít nhất 12 ký tự):

   ```bash
   cp .env.example .env
   ```

3. Khởi chạy container SQL Server:

   ```bash
   docker compose up -d
   ```

   *(SQL Server sẽ chạy tại cổng `1433`)*

4. Tạo database và tài khoản SQL (lần đầu, và chạy lại sau khi kéo code mới; không mất dữ liệu):

   ```powershell
   .\bootstrap.ps1
   ```

---

### Bước 2: Khởi động Backend API (`homestore-api`)

1. Mở một terminal mới và di chuyển vào thư mục `homestore-api`:

   ```bash
   cd homestore-api
   ```

2. Khởi chạy ứng dụng (script sẽ tự động nạp các biến môi trường từ `infrastructure/.env`):
   - Trên **Windows (PowerShell)**:

     ```powershell
     .\run-api.ps1
     ```

     *(Hoặc nếu chạy trực tiếp qua Maven Wrapper: nạp biến môi trường rồi chạy `.\mvnw.cmd spring-boot:run`)*
   - Trên **macOS / Linux**:

     ```bash
     export $(cat ../infrastructure/.env | xargs) && ./mvnw spring-boot:run
     ```

   *(Backend API sẽ tự động xác thực Flyway migrations V1 $\rightarrow$ V14 và phục vụ tại `http://localhost:18080`)*

---

### Bước 3: Khởi động Frontend Web (`homestore-web`)

1. Mở một **Terminal mới** (giữ nguyên Terminal đang chạy Backend) và di chuyển vào thư mục `homestore-web`:
   ```powershell
   cd homestore-web
   npm.cmd ci        # chỉ lần đầu
   ```

2. Khởi chạy máy chủ giao diện Web:
   ```powershell
   npm.cmd run dev
   ```

*(Khi terminal hiện `✓ Ready` trên `http://localhost:3000`, bạn mở trình duyệt truy cập `http://localhost:3000`)*

---

## 4. Bản Đồ Tính Năng & Đường Dẫn Truy Cập (Feature Map & Routes)

### A. Dành Cho Khách Hàng (Storefront)

| Đường dẫn | Chức năng |
| --- | --- |
| `http://localhost:3000/` | Trang chủ: Hero banner, Danh mục nổi bật, Bestsellers, Khối cam kết dịch vụ. |
| `http://localhost:3000/products` | Danh mục sản phẩm: Bộ lọc đa năng (Danh mục, Thương hiệu, Khoảng giá, Sắp xếp). |
| `http://localhost:3000/products/[slug]` | Chi tiết sản phẩm: Bộ sưu tập ảnh media, Chọn biến thể thuộc tính, Giá theo biến thể, Thả tim, Thêm giỏ hàng. |
| `http://localhost:3000/cart` | Giỏ hàng: Xem sản phẩm đã chọn, Tăng/giảm số lượng, Kiểm tra tồn kho, Xóa mục. |
| `http://localhost:3000/checkout` | Thanh toán: Nhập địa chỉ giao hàng, Chọn hình thức (COD / Chuyển khoản), Đặt hàng và trừ tồn kho tự động. |
| `http://localhost:3000/orders` | Tra cứu đơn hàng bằng mã đơn và số điện thoại. |
| `http://localhost:3000/orders/[orderNumber]` | Chi tiết đơn hàng; người lạ phải nhập đúng số điện thoại mới xem được. |
| `http://localhost:3000/account/orders` | Lịch sử mua hàng: Danh sách các đơn hàng đã đặt của tài khoản. |
| `http://localhost:3000/account/wishlist` | Sản phẩm yêu thích: Quản lý danh sách sản phẩm đã thả tim (lưu trữ localStorage). |
| `http://localhost:3000/account/addresses` | Sổ địa chỉ nhận hàng: Thêm, Sửa, Xóa và Đặt địa chỉ mặc định (Nhà riêng / Văn phòng). |
| `http://localhost:3000/account/profile` | Thông tin tài khoản: Cập nhật Họ tên và Đổi mật khẩu bảo mật (tối thiểu 8 ký tự). |
| `http://localhost:3000/login` & `/register` | Đăng nhập & Đăng ký tài khoản an toàn với CSRF & Cookie-based Session. |

---

### B. Dành Cho Quản Trị Viên (Admin Dashboard)

> 🔑 **Tài khoản quản trị:** lấy từ `ADMIN_EMAIL`, `ADMIN_PASSWORD` trong `infrastructure/.env`, đăng nhập tại `/login`.
> Không ghi mật khẩu vào tài liệu này.


| Đường dẫn | Chức năng |
| --- | --- |
| `http://localhost:3000/admin` | Bảng điều khiển tổng quan quản trị HomeStore. |
| `http://localhost:3000/admin/products` | Quản lý sản phẩm: Danh sách sản phẩm, Tìm kiếm, Thêm mới. |
| `http://localhost:3000/admin/products/[id]` | Trình chỉnh sửa sản phẩm: Sửa thông tin, Quản lý biến thể, Thiết lập giá bán, Điều chỉnh tồn kho, Thêm ảnh media. |
| `http://localhost:3000/admin/orders` | Quản lý đơn hàng: Xem danh sách theo trạng thái (PENDING, CONFIRMED, PROCESSING, SHIPPED, DELIVERED, CANCELLED). |
| `http://localhost:3000/admin/orders/[id]` | Xử lý đơn hàng: Quy trình Xác nhận $\rightarrow$ Đóng gói $\rightarrow$ Giao hàng $\rightarrow$ Hoàn thành $\rightarrow$ Hủy đơn & Hoàn lại tồn kho. |
| `http://localhost:3000/admin/categories` | Quản lý danh mục: Phân cấp danh mục cha - con, Trạng thái hiển thị, Thêm/Sửa/Xóa. |
| `http://localhost:3000/admin/brands` | Quản lý thương hiệu: Tên, Slug, Logo, Website phân phối, Thêm/Sửa/Xóa. |
| `http://localhost:3000/admin/attributes` | Quản lý thuộc tính: Màu sắc, Dung tích, Công suất, Kích thước và các giá trị con (Values). |
| `http://localhost:3000/admin/inventory` | Quản lý tồn kho: Thống kê KPI (Khả dụng, Đã giữ, Cảnh báo tồn thấp), Nhập/Xuất kho nhanh ($\pm$). |
| `http://localhost:3000/admin/banners` | Quản lý banner: Thêm/Sửa banner quảng cáo, Chọn vị trí Hero Slider, Top Promo, Sidebar, Footer. |
| `http://localhost:3000/admin/homepage` | Cấu hình trang chủ: Bật/Tắt (Toggle) hiển thị các khối giao diện trên storefront. |
| `http://localhost:3000/admin/customers` | Quản lý khách hàng: Thống kê số đơn đã đặt, Tổng tiền chi tiêu, Khóa/Mở khóa tài khoản thành viên. |
| `http://localhost:3000/admin/payments` | Cấu hình thanh toán: Cài đặt hạn mức COD, Tài khoản ngân hàng nhận tiền, Đối soát thanh toán đơn hàng. |
| `http://localhost:3000/admin/shop` | Thông tin shop: Bật tắt nhận đơn trên web, số điện thoại, Zalo, địa chỉ, giờ bán, tài khoản và ảnh mã QR nhận tiền. |

---

## 5. Lệnh Kiểm Thử & Đảm Bảo Chất Lượng (Verification Commands)

- **Biên dịch & Kiểm thử Backend**:

  ```bash
  cd homestore-api
  .\mvnw.cmd test-compile
  ```

- **Kiểm tra Kiểu dữ liệu Frontend (Typecheck)**:

  ```bash
  cd homestore-web
  npx tsc --noEmit
  ```

- **Kiểm tra Build Production Frontend**:

  ```bash
  cd homestore-web
  npm run build
  ```
