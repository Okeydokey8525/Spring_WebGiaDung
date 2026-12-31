# Rà soát mở bán Gia Dụng Trâm Ank

Phạm vi là website của một shop bán hàng của mình. Tình trạng hồ sơ của chủ shop và hạ tầng công khai cần xác minh riêng.

## Pháp lý và nội dung công khai

| Việc cần hoàn tất | Tình trạng shop và cách đối chiếu |
|---|---|
| Xác định chủ thể kinh doanh | Chốt tên đứng hồ sơ, mô hình hộ kinh doanh hoặc doanh nghiệp phù hợp, địa chỉ, giấy tờ và mã số thuế. Chưa có giấy tờ thực tế để xác nhận. Đối chiếu quy định đăng ký doanh nghiệp và các sửa đổi. [Nghị định 168/2025/NĐ-CP](https://vanban.chinhphu.vn/?docid=214334&pageid=27160) · [Nghị định 296/2026/NĐ-CP](https://vanban.chinhphu.vn/?classid=1&docid=218986&orggroupid=2&pageid=27160) |
| Thông báo website bán hàng | Mô hình một shop tự bán có chức năng đặt hàng trực tuyến thuộc diện cần rà theo thủ tục thông báo nền tảng kinh doanh trực tiếp. Chuẩn bị hồ sơ theo Nghị định 248 và kiểm tra thủ tục với cơ quan cấp tỉnh nơi đặt shop trước khi mở nhận đơn. Chưa xác minh hồ sơ đã được nộp hoặc xác nhận. [Luật 122/2025/QH15](https://vanban.chinhphu.vn/?docid=216503&pageid=27160) · [Nghị định 248/2026/NĐ-CP](https://vanban.chinhphu.vn/?docid=218747&pageid=27160&typegroupid=4) · [Thủ tục do Bộ Công Thương công bố](https://dichvucong.moit.gov.vn/VdxpTTHCOnlineDetail.aspx?DocId=340) |
| Thông tin giao dịch từ xa | Điền thông tin bên bán, kênh liên hệ và tiếp nhận khiếu nại. Kiểm giá, thông số, phí giao, thời gian giao, phương thức thanh toán, điều kiện và cách đổi trả trước khi mở. Hai chính sách shop đang là bản nháp. [Luật 19/2023/QH15 về bảo vệ quyền lợi người tiêu dùng](https://vanban.chinhphu.vn/?docid=208363&pageid=27160) |
| Dữ liệu cá nhân | Lập danh sách tên, email, SĐT, địa chỉ, tọa độ ghim tự chọn, đơn hàng và dữ liệu gắn với tài khoản. Công bố rõ mục đích, phạm vi chia sẻ cho hãng giao và bên xử lý, thời hạn lưu, kênh thực hiện quyền của khách. Đối chiếu việc đánh giá tác động và chuyển dữ liệu ra nước ngoài nếu có với mô hình, hosting và nhà cung cấp thực tế. [Luật 91/2025/QH15](https://vanban.chinhphu.vn/?docid=214590&pageid=27160) · [Nghị định 356/2025/NĐ-CP](https://vanban.chinhphu.vn/?docid=216387&pageid=27160&typegroupid=4) |
| Thuế và hóa đơn | Xác minh nghĩa vụ theo chủ thể, doanh thu và kênh bán với cơ quan thuế quản lý. Đối soát sao kê và số COD với báo cáo shop. [Trao đổi của Cục Thuế về các kênh bán](https://baochinhphu.vn/truc-tiep-hoi-thao-nhung-quy-dinh-quan-trong-khi-trien-khai-chinh-sach-thue-moi-102260720133126432.htm) |

## Kiểm tra kỹ thuật trên hosting thật

- Chỉ mở HTTPS qua reverse proxy. Spring và SQL nằm trên mạng riêng. Đặt `HOMESTORE_COOKIE_SECURE=true` và xác minh cookie phiên thật có `Secure`, `HttpOnly`, `SameSite=Lax`. Chỉ nhận header chuyển tiếp qua proxy tin cậy đã bỏ các giá trị do khách gửi.
- Bật xác thực hai lớp cho từng tài khoản cửa hàng tại `/admin/security` và lưu mã khôi phục. Trên hạ tầng thật, xác minh HTTPS, sao lưu riêng khóa `HOMESTORE_MFA_KEY` và kiểm tra cả trang lẫn API admin. Giới hạn tại proxy cho đăng nhập, xác thực mã, đăng ký, checkout, tra đơn và upload. Chốt ngưỡng dựa vào số liệu staging.
- Xác định người vận hành có quyền xác minh chủ tài khoản và thông báo qua kênh đã kiểm chứng khi người dùng mất cả điện thoại lẫn mã dự phòng. [Quy trình khôi phục quản trị](KHOI_PHUC_TAI_KHOAN_QUAN_TRI.md).
- Nối giám sát lỗi 5xx, tăng đột biến 429, dung lượng ổ đĩa và tải cơ sở dữ liệu. API đếm chặn bằng `homestore.security.rate_limited`. Kiểm thử tải giới hạn trong staging và xác minh chống DDoS tại nhà cung cấp.
- Sao lưu SQL và thư mục ảnh, gồm thư mục `transfer-qr`. Thử phục hồi ở môi trường riêng. Thiết lập xác minh chứng thư SQL ở production bằng cấu hình JDBC của hạ tầng thật. Quét lại thư viện khi build.
- Dùng VietQR nhận tiền theo số tài khoản. Kiểm tra đúng người nhận bằng ứng dụng ngân hàng sau khi cấu hình. Ghi nhận chuyển khoản theo sao kê và đối soát, giữ quyền thay đổi thông tin nhận tiền cho chủ shop.

Các điểm trên cần kiểm tra bằng giấy tờ và cấu hình thật trước khi bật nhận đơn.
