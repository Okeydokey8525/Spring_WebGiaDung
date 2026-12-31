# Pháp lý và vận hành

> Xem [Rà soát mở bán Gia Dụng Trâm Ank](RA_SOAT_MO_BAN.md) để đối chiếu tình trạng hiện tại và nguồn chính thức. Các ghi chú bên dưới là bản tổng hợp cũ.

> **Chưa đối chiếu văn bản gốc.** Tổng hợp ngày 2026-12-23 từ các nguồn cuối file, không phải tư vấn pháp lý.
> Trước khi mở đặt hàng, hỏi Sở Công Thương tỉnh nơi đặt shop.

## Trước khi mở đặt hàng trên web

| Việc | Theo các nguồn đã đọc |
|---|---|
| Web có giỏ hàng hoặc form đặt hàng | Phải được xác nhận thông báo **trước khi** hoạt động. Từ 1/7/2026 do UBND cấp tỉnh xử lý qua Cổng dịch vụ công quốc gia, Mẫu số 01, 3 ngày làm việc (Luật 122/2025/QH15, NĐ 248/2026) |
| Web chỉ giới thiệu hàng, liên hệ qua gọi hoặc Zalo | Theo nguồn đã đọc thì không phải thông báo |
| Cá nhân chưa đăng ký hộ kinh doanh có nộp được không | **Các nguồn nói khác nhau** ⇒ phải hỏi |
| Thay đổi thông tin web | Báo trong 20 ngày làm việc |
| Thuế hộ kinh doanh | Doanh thu tới 1 tỷ đồng/năm không phải chịu thuế nhưng vẫn phải kê khai (NĐ 141/2026) |

⇒ Cách làm an toàn: mở web với công tắc **"Cho đặt hàng" tắt** (chỉ giới thiệu, gọi, Zalo), xong thủ tục mới bật.
Công tắc nằm ở `/admin/shop`. Web mới cài thì tắt sẵn; database đã có đơn từ trước thì đang bật, phải tự tắt.

## Thông tin web phải hiện

- [ ] Tên chủ sở hữu, địa chỉ, mã số thuế hoặc số đăng ký (điền ở `/admin/shop`, hiện ở chân trang)
- [ ] Điện thoại liên hệ (điền ở `/admin/shop`, cần chủ shop đồng ý)
- [ ] Chính sách bảo vệ dữ liệu cá nhân: thu gì, để làm gì, giữ bao lâu
- [ ] Vận chuyển, đổi trả, thanh toán
- [ ] Cách tiếp nhận và xử lý khiếu nại

## Giảm giá

Đọc ngày 2026-12-24 từ hai bài phân tích, chưa đọc văn bản gốc. Nghị định 239/2026/NĐ-CP, hiệu lực 26/6/2026, sửa NĐ 81/2018:

- Bỏ mức giảm tối đa (trước là 50%) và bỏ giới hạn tổng số ngày giảm giá trong năm (trước là 120 ngày).
- Bài của KPMG nói việc thông báo giờ chủ yếu còn với khuyến mãi may rủi có tổng giải từ 100 triệu đồng. Từ đó **suy ra** giảm giá
  thông thường không phải thông báo; hai bài không nói riêng về hộ kinh doanh ⇒ hỏi lại Sở Công Thương.
- Vẫn không được khuyến mãi: rượu, thuốc lá, xổ số, sữa thay thế sữa mẹ, thuốc kê đơn. Shop có bán bánh kẹo, đồ uống thì để ý.
- Giá gạch ngang phải là giá shop bán thật trước đó. Web tự lấy giá thường của món, không cho gõ giá cũ khi tạo đợt giảm.

## Nội dung

Mẹo tự viết thì được. Tổng hợp tin báo chí là hoạt động cần giấy phép ⇒ không làm.

## Vận hành

- [ ] Sao lưu database và thư mục ảnh mỗi ngày, có một bản ở nơi khác; thử khôi phục trước khi mở
- [ ] Production dùng SQL Server **Express**, không dùng bản Developer (không có quyền dùng cho kinh doanh)
- [ ] Bật `READ_COMMITTED_SNAPSHOT` cho database production
- [ ] HTTPS, cookie `Secure`, giới hạn số lần đăng nhập và tra cứu đơn
- [ ] `ADMIN_PASSWORD` mới, không dùng mật khẩu nào từng có trong Git
- [ ] Dữ liệu khách: chỉ người xử lý đơn xem được, không gửi danh sách khách qua nhóm chat

## Nguồn

- https://ltvlaw.com/tin-tuc/thong-bao-website-bo-cong-thuong
- https://vutruso.com/website-ban-hang-co-phai-thong-bao-bo-cong-thuong/
- https://thuvienphapluat.vn/van-ban/Thuong-mai/Nghi-dinh-248-2026-ND-CP-huong-dan-Luat-Thuong-mai-dien-tu-713280.aspx
- https://xaydungchinhsach.chinhphu.vn/toan-van-nghi-dinh-so-141-2026-nd-cp-nang-nguong-doanh-thu-khong-phai-chiu-thue-len-1-ty-dong-119260504154326455.htm
- https://luatvietnam.vn/doanh-nghiep/diem-moi-ve-xuc-tien-thuong-mai-tai-nghi-dinh-239-2026-nd-cp-561-111132-article.html
- https://kpmg.com/vn/vi/insights/2026/07/decree-239-on-sales-promotion.html
