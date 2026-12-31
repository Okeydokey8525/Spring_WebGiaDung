# Khôi phục tài khoản quản trị khi mất điện thoại và mã dự phòng

Quy trình này dành cho tài khoản cửa hàng đã bật xác thực hai lớp và còn nhớ mật khẩu. Người vận hành máy chủ có thể thực hiện cả khi người bị khóa là chủ shop duy nhất. Việc cấp mã thực hiện trong bảng điều khiển riêng của máy chủ hoặc SQL Server.

## Xác minh trước khi cấp mã

1. Gặp trực tiếp hoặc gọi video qua kênh đã xác nhận trước sự cố. Đối chiếu người đang yêu cầu với giấy tờ gốc và hồ sơ chủ cửa hàng hoặc nhân viên đã có trước đó. Khi người cần khôi phục là chủ shop duy nhất, người xác minh là người chịu trách nhiệm vận hành máy chủ có thể đối chiếu hồ sơ chủ shop đã xác nhận.
2. Nếu chưa xác nhận được danh tính hoặc quyền với tài khoản, dừng cấp mã. Email, số điện thoại hoặc ảnh giấy tờ do người yêu cầu vừa gửi không đủ để phê duyệt.
3. Nếu tài khoản chưa xác minh email hoặc thư chưa gửi được, thông báo qua kênh liên hệ đã xác minh trước đó và cung cấp cách liên hệ lại nếu có nhầm lẫn. Ghi mã hồ sơ và mã người thực hiện nội bộ. Tránh nhập số giấy tờ, ảnh giấy tờ, mật khẩu hoặc mã xác thực vào hồ sơ.

## Cấp mã trên máy phát triển

Chạy từ thư mục dự án khi SQL Server Docker đang hoạt động. Dùng email đúng trong tài khoản, mã hồ sơ, mã người xác minh và hình thức đã thực hiện.

```powershell
.\infrastructure\issue-mfa-reset.ps1 -Email 'ten-tai-khoan@example.test' -CaseReference 'HS-001' -VerifierReference 'VANHANH-01' -Method IN_PERSON
```

Dùng `LIVE_VIDEO` nếu đã xác minh qua video. Lệnh chỉ làm việc với `HomeStoreDb`. Trên bản triển khai khác, người vận hành có quyền quản lý SQL Server chạy `dbo.issue_staff_mfa_reset` trên đúng cơ sở dữ liệu, truyền email, mã hồ sơ, mã người xác minh và hình thức. Mã hiển thị một lần và có hiệu lực 15 phút. Chuyển mã qua kênh đã xác minh. Tránh lưu mã trong tệp, lịch sử trao đổi hoặc ảnh màn hình.

## Chủ tài khoản ghép điện thoại mới

1. Nhận mã rồi nhập email và mật khẩu ở [trang đăng nhập local](http://localhost:3000/login). Chọn **Mất điện thoại và mã dự phòng**.
2. Nhập mã vừa được cấp. Quét QR bằng ứng dụng xác thực trên điện thoại mới và nhập mã 6 chữ số từ ứng dụng để chốt. Nếu phiên nhập mật khẩu hết hạn, đăng nhập lại rồi nhập mã đặt lại nếu vẫn còn hiệu lực.
3. Lưu tám mã dự phòng mới. Đăng nhập lại bằng mã 6 chữ số kế tiếp. Các phiên cũ và bộ mã dự phòng trước đó đã hết hiệu lực.

## Tra nhật ký

Chủ tài khoản xem mười lượt gần nhất ở [Admin → Xác thực hai lớp](http://localhost:3000/admin/security). Người vận hành có thể tra hồ sơ đầy đủ theo mã hồ sơ trong SQL Server.

```sql
SELECT case_ref, user_id, verifier_ref, verification_method, issued_by,
       issued_at, expires_at, revoked_at, completed_at
FROM dbo.staff_mfa_reset
WHERE case_ref = 'HS-001'
ORDER BY id DESC;
```

Giờ trong SQL là UTC. Màn hình admin hiển thị giờ Việt Nam. `issued_by` là danh tính đăng nhập SQL và `verifier_ref` là mã người trực tiếp xác minh.

## Thiết lập email bảo mật

1. Người vận hành đặt `HOMESTORE_SECURITY_MAIL_ENABLED=true`, `HOMESTORE_SECURITY_MAIL_FROM` và các biến `HOMESTORE_SMTP_*` theo mẫu `infrastructure/.env.example`. Dùng tài khoản SMTP của cửa hàng, lưu mật khẩu bên ngoài kho mã nguồn và giữ STARTTLS cho máy chủ SMTP bên ngoài. Khởi động lại backend để nhận cấu hình.
2. Trong [Admin → Xác thực hai lớp](http://localhost:3000/admin/security), đăng nhập bằng xác thực hai lớp rồi dùng mục **Email thông báo bảo mật** để xác minh hộp thư đăng nhập. Thư xác minh địa chỉ có mã riêng chỉ dùng cho bước này. Giao diện sẽ báo khi địa chỉ đã xác minh.
3. Từ thời điểm email được xác minh, hệ thống gửi thư khi người vận hành cấp mã đặt lại, khi người dùng xác nhận điện thoại mới sau xác minh và khi đăng nhập bằng một mã dự phòng. Thư cảnh báo chỉ ghi sự kiện, thời điểm và cách liên hệ nếu người dùng không nhận ra hoạt động. Mã đặt lại vẫn được bàn giao qua kênh đã xác minh theo quy trình ở trên.

Nếu có lỗi SMTP, việc lấy lại tài khoản vẫn đi theo quy trình và thư cảnh báo ở hàng đợi sẽ được gửi lại. Người vận hành có thể đối chiếu `event_kind`, `occurred_at`, `attempts`, `available_at` và `sent_at` trong `dbo.staff_security_mail`. `sent_at` là lúc máy chủ SMTP nhận thư. Kiểm tra hộp thư thực tế khi cấu hình lần đầu. [Tài liệu SMTP của Spring Boot](https://docs.spring.io/spring-boot/reference/io/email.html)

Quy trình dùng xác minh danh tính và thông báo qua kênh đã xác nhận trước sự cố. [OWASP hướng dẫn đặt lại MFA](https://cheatsheetseries.owasp.org/cheatsheets/Multifactor_Authentication_Cheat_Sheet.html#resetting-mfa) · [NIST hướng dẫn khôi phục tài khoản](https://pages.nist.gov/800-63-4-Implementation-Resources/account-recovery/index.html)
