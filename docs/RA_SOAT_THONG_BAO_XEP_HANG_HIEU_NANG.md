# Rà soát thông báo, xếp hạng và hiệu năng

## Vận hành thông báo

- Gmail SMTP dùng `smtp.gmail.com`, cổng 587 và STARTTLS. Điền `HOMESTORE_SECURITY_MAIL_FROM` và `HOMESTORE_SMTP_USERNAME` bằng Gmail chủ shop, đặt mật khẩu ứng dụng vào `HOMESTORE_SMTP_PASSWORD` trong `infrastructure/.env`. Người vận hành bật cấu hình sau khi đã có thông tin hợp lệ. [Cấu hình SMTP Gmail](https://support.google.com/mail/answer/7104828?hl=vi) · [Mật khẩu ứng dụng](https://support.google.com/mail/answer/185833?hl=vi)
- Chủ shop bật xác thực hai lớp, xác minh địa chỉ và bấm **Gửi thử cảnh báo** trong [trang Xác thực hai lớp](http://localhost:3000/admin/security). Thao tác thử không tạo đơn và không đặt lại bảo mật.
- Đơn web mới đã lưu được đưa vào hàng đợi cùng giao dịch. Mặc định người nhận là chủ shop đã xác minh. Để chỉ định người nhận, đặt `HOMESTORE_ORDER_NOTICE_RECIPIENT` thành địa chỉ đã xác minh của chủ shop hoặc nhân viên có quyền Đơn hàng. Thư chỉ có mã đơn và giờ. Khi SMTP lỗi tạm thời, trạng thái chờ và lần thử được lưu trong SQL.
- Màn quản trị luôn báo số đơn web chờ xác nhận cho tài khoản có quyền Đơn hàng. Máy tính có thể bật thông báo trình duyệt trong lúc mở quản trị. Trên điện thoại có thể bật thông báo từ ứng dụng Gmail khi hộp thư thật đã kết nối. Trình duyệt di động cần Service Worker để hỗ trợ thông báo riêng. [Khả năng thông báo theo trình duyệt](https://developer.mozilla.org/en-US/docs/Web/API/Notification/Notification)

## Cách xếp hạng hiện tại

- Tin tức tính lượt đọc theo hôm nay, 7 ngày hoặc 30 ngày theo giờ Việt Nam. Chỉ lấy bài đã công bố và đang hiện. Bài bằng lượt xếp theo ngày đăng rồi ID. Bài chi tiết dùng riêng API xếp hạng để tải mục xem nhiều.
- Sản phẩm có ba cách sắp xếp lượt xem theo kỳ trên toàn bộ kết quả khớp bộ lọc, ưu tiên mặt hàng còn bán được. Báo cáo quản trị đã có lượt xem và sản phẩm bán chạy theo kỳ. Tìm kiếm đang có danh sách thịnh hành dựa trên lượt mở từ kết quả và lượt xem.
- Màn đăng bài đã gợi ý chủ đề, hashtag và sản phẩm liên quan từ tiêu đề, nội dung và danh mục. Màn đăng sản phẩm có gợi ý danh mục và thông số. Xếp hạng lượt xem và bán chạy là hai tín hiệu độc lập để người bán so độ quan tâm với nhu cầu mua.

## Kết quả thử theo vai trò

- Khách vãng lai và hai tài khoản mua hàng thử qua tìm kiếm, lọc 24 cm, giữ dấu tích khi quay lại giỏ, thanh toán COD và chuyển khoản, tra đơn và giới hạn xem đơn của người khác. Luồng màn hình thực hiện trên Edge 1440×900 và 390×844. Ảnh trên bản sao không gắn kho ảnh thật. Kiểm tra riêng bản local trả HTTP 200 cho sáu tệp banner và hai ảnh sản phẩm được lấy mẫu.
- Nhân viên Hàng hóa thử tạo hai SKU, mở bán thử và nhận thêm tồn. Nhân viên Tin tức thử bài ẩn. Nhân viên Đơn hàng thử nhận một thư với một đơn gửi lại cùng mã, xác nhận đơn, bàn giao, ghi tiền COD và hoàn một phần. Nhân viên Số liệu đọc báo cáo có số hoàn. Chủ shop khóa tài khoản thử và phiên cũ bị thu hồi. Các quyền chéo và yêu cầu ghi thiếu CSRF bị từ chối.
- SMTP cục bộ thử thư đơn mới và nút **Gửi thử cảnh báo**. Thư đơn không có điện thoại và email của khách. Máy này kết nối được tới Gmail qua TCP 587. Tài khoản SMTP thật chưa được nhập và chủ shop chưa xác minh Gmail.
- Backend đạt 447 bài kiểm thử. Next build, typecheck và ESLint tệp thay đổi đạt. npm audit phần runtime trả về 0 mục báo cáo tại thời điểm rà.

## Đo tải trang

Edge headless trên bản production local, ba lượt mỗi URL, tắt cache trình duyệt trước và sau, dùng cùng sản phẩm và bài tin. Điện thoại là khung mô phỏng 390×844. Bảng dùng trung vị thời gian nội dung lớn nhất xuất hiện, tính bằng giây. Các số là đo trong phòng thử, chưa đại diện cho người mua trên mạng và thiết bị thật. [Cách đo Web Vitals](https://web.dev/articles/vitals-measurement-getting-started)

| Trang | Máy tính trước → sau | Điện thoại trước → sau |
|---|---:|---:|
| Trang chủ | 0,584 → 0,500 | 0,380 → 0,416 |
| Danh sách sản phẩm trang 2 | 0,252 → 0,268 | 0,256 → 0,260 |
| Chi tiết sản phẩm | 0,300 → 0,444 | 0,356 → 0,204 |
| Danh sách tin | 0,296 → 0,264 | 0,268 → 0,284 |
| Chi tiết tin | 0,324 → 0,352 | 0,384 → 0,320 |
| Giỏ | 0,196 → 0,204 | 0,220 → 0,224 |
| Đặt hàng khi shop tắt nhận đơn | 0,180 → 0,184 | 0,196 → 0,180 |
| Đăng nhập | 0,228 → 0,212 | 0,224 → 0,232 |
| Đăng ký | 0,208 → 0,224 | 0,236 → 0,220 |

Trang chủ trên điện thoại giảm khoảng 69 KiB dữ liệu cùng máy chủ. Chi tiết sản phẩm desktop có CLS từ 0,111 xuống 0 trong mẫu đo. LCP desktop của cùng trang dao động 0,204–1,404 giây trong lượt đo bổ sung, cần đo tải nguội và kiểm ảnh chính tiếp. Mười bảy trang quản trị đo một lượt trên mỗi màn hình, gồm tổng quan, hàng hóa, nhập hàng loạt, kho, đơn, in phiếu, đối soát, tin, khách, hộp thư, số liệu, nhân viên, bảo mật và chính sách. Không có tràn ngang trong các lượt đo. LCP quản trị quan sát được từ 0,156 tới 2,176 giây trên máy tính và từ 0,156 tới 0,272 giây ở khung điện thoại.

## Các việc trước và sau mở bán

| Ưu tiên | Việc cần hoàn tất | Điều kiện kiểm tra |
|---|---|---|
| Trước mở bán | Kết nối Gmail thật, xác minh email chủ shop và thử nhận cảnh báo | Thư đến hộp thư chỉ định. Người vận hành thấy mục đã gửi trong SQL và nhận báo trên điện thoại |
| Trước mở bán | Kiểm HTTPS, cookie Secure, quyền SQL, sao lưu và khôi phục trên hạ tầng thật | Xác nhận từ máy ngoài mạng nội bộ, kiểm REST theo vai trò và thử phục hồi bản sao |
| Trước mở bán | Theo dõi hàng đợi SMTP và đơn chờ xác nhận | Có cảnh báo vận hành khi thư chờ lâu hoặc còn đơn quá thời gian shop chốt |
| Trước mở bán | Đo lại tải nguội chi tiết sản phẩm trên máy tính và cân nhắc đặt nút chốt ở tầm tay trên checkout điện thoại | Theo dõi ảnh chính, mạng chậm và hoàn thành biểu mẫu giao hàng trên thiết bị thật |
| Sau khi có dữ liệu | Đo tỷ lệ tìm thấy hàng, thêm giỏ và đặt mua theo sản phẩm | Có số liệu đủ theo danh mục, tách lượt xem khỏi đơn hủy và đơn hoàn |
| Sau khi có dữ liệu | Cải tiến gợi ý hàng bằng SKU đang xem, giỏ và nhóm món thường mua cùng | Gợi ý còn bán được, đo tỷ lệ nhấp và mua so với cách xếp hiện tại |
| Sau khi có dữ liệu | Đo chất lượng gợi ý khi đăng | Ghi mức chấp nhận danh mục, thông số, hashtag và sản phẩm gắn bài. Ưu tiên cải thiện các loại thường phải sửa |
| Khi cần một kênh riêng | Báo trên điện thoại khi đóng quản trị, độc lập với Gmail | Chọn Web Push hay dịch vụ SMS, thử quyền nhận, thiết bị mất kết nối và quy trình hủy thiết bị |
| Liên tục | Theo dõi trải nghiệm thực tế và dung lượng ảnh | Đo tải trang trên mạng thật và thiết bị thật, đặt chỉ số cho trang chủ, sản phẩm, giỏ, đặt hàng và tin tức |

Kiểm tra phân quyền và luồng xác thực được thực hiện trên local hoặc bản sao cơ sở dữ liệu. Trạng thái triển khai công khai cần được xác nhận riêng. [OWASP ASVS](https://asvs.owasp.org/)
