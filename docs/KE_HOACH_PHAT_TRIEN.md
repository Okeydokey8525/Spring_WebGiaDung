# Kế hoạch phát triển — Gia Dụng Trâm Anh

> Làm lần lượt từ trên xuống, xong giai đoạn nào kiểm tra giai đoạn đó. Không gắn ngày.
> Mục tiêu gần nhất: có bản chạy được để cho chủ shop xem trực tiếp.

## Quyết định đã chốt

| Việc | Quyết định |
|---|---|
| Tên | Gia Dụng Trâm Anh |
| Cơ sở dữ liệu | Giữ SQL Server. Đơn hàng, tồn kho, tiền cần transaction; đổi sang MongoDB phải viết lại gần hết phần lưu trữ |
| Khách hàng | Phần lớn dùng điện thoại, ở quê ⇒ thiết kế cho điện thoại trước, chữ to, ít ô nhập, không bắt nhập email |
| Kiểu trang chủ | "Làn đi chợ" (xanh lá, hồng, vàng, dải đan), chọn ngày 2026-12-23. Màu và chữ ở `THUONG_HIEU_VA_NOI_DUNG.md` |
| Phí ship | Không cố định. Shop báo từng đơn, có thể miễn phí |
| Điện thoại, Zalo, tài khoản ngân hàng | Để trống tới khi chủ shop đồng ý và đưa số thật. Không điền số giả |
| Học từ web khác | Chỉ mượn cách bố cục và ý tưởng; không chép mã, ảnh, chữ, logo |

## Giai đoạn 1 — Sửa nền ✅

Xem `AI_CHANGELOG.md` ngày 2026-12-23.

## Giai đoạn 2 — Thương hiệu và phần khách xem

1. ✅ Phác thảo 2 kiểu trang chủ, đã chọn "Làn đi chợ".
2. ✅ Đầu trang, chân trang, bảng danh mục; trên điện thoại có thanh dưới cùng 4 nút.
3. ✅ Trang chủ: khối nào không có dữ liệu thì ẩn. Không đếm ngược giả, không cửa sổ bật lên. Khối "Tin tức" tự hiện
   khi có bài viết.
4. ✅ Trang danh sách: lọc, đếm, sắp xếp ở server; "Xem thêm" 12 món mỗi lần. Đã duyệt 2026-12-24.
5. ✅ Tìm kiếm ở server: không dấu, từ đồng nghĩa ("mền" ra "chăn"), khoảng giá ("chảo dưới 300k"), gõ sai chữ.
   Thêm cặp từ ở `SearchTerm.SAME_GOODS`.
6. Trang giao hàng và phí ship, đổi trả, bảo vệ thông tin khách: chờ chủ shop chốt nội dung rồi gắn vào chân trang.
7. ✅ Trang chi tiết: ảnh, giá, tồn, nút gọi và Zalo to, món liên quan, món vừa xem. Đã duyệt 2026-12-24.
8. ✅ Tốc độ: tải dần khi cuộn, ảnh tải lên tự thu nhỏ thành 3 cỡ.

## Giai đoạn 3 — Quản trị cho người không rành máy tính

1. ✅ Thêm sản phẩm trên điện thoại: chụp ảnh, nhập tên, giá, số lượng là đăng được. Cân nặng và kích thước có ô riêng để tính ship.
2. ✅ Tải ảnh thật: kiểm tra nội dung tệp, đặt tên ngẫu nhiên, không nhận SVG, tự tạo các cỡ ảnh.
3. ✅ Đơn hàng: việc cần làm ngay nằm trên cùng.
4. ✅ Bảng số liệu: doanh thu không tính đơn hủy, đơn chờ, hàng sắp hết, bán chạy.
5. ✅ Banner có ngày bắt đầu, ngày kết thúc và ảnh riêng cho điện thoại; có sẵn 8 ảnh minh họa để chọn. Đã duyệt 2026-12-24.
6. ✅ Thông tin shop và ảnh mã QR nhận tiền do shop tự làm rồi tải lên; lưu trong database thay cho trình duyệt (chờ duyệt).
   Không gợi ý phí ship: shop tự báo phí cho từng đơn (chủ dự án chốt 2026-12-24).
7. ✅ Công tắc **"Cho đặt hàng"**: tắt thì web chỉ giới thiệu sản phẩm kèm nút gọi và Zalo (xem `PHAP_LY_VAN_HANH.md`).
   Chờ duyệt.

## Giai đoạn 4 — Tin tức và tìm trên Google

1. ✅ Bài viết, hẹn ngày đăng, hashtag và món tự tìm theo bài. Đã duyệt 2026-12-24. Ảnh giữa bài và chuyên mục: chờ duyệt.
2. Đường dẫn chuẩn, dữ liệu có cấu trúc, sitemap, ảnh chia sẻ Facebook.

## Phần máy tự làm

Nguyên tắc: chủ shop chỉ đăng, máy lo phần còn lại; việc máy điền sẵn thì người đăng luôn sửa được.

| Việc | Cách làm | Giai đoạn |
|---|---|---|
| Đường dẫn, tiêu đề và mô tả cho Google | Sinh từ tên và mô tả ngắn | 3 |
| Cắt, nén ảnh | Tự tạo các cỡ khi tải lên | 3 |
| Món tương tự, "Có thể nhà mình cần" | K món gần nhất (KNN): cùng danh mục, tên và mô tả giống nhau (TF-IDF), trùng thuộc tính, giá gần nhau, hay được mua cùng đơn | 2 |
| Hiểu câu tìm | Tách khoảng giá, "rẻ nhất", "còn hàng" ra khỏi tên món; không có món đúng thì đưa món gần nhất và nói rõ | 2 |
| Hashtag cho bài | Loại hàng được nhắc tới và cụm từ lặp lại trong bài; người viết sửa được | 4 |
| Bán chạy | Đếm số lượng trong đơn không hủy, 30 ngày gần nhất | 2 |
| Vừa xem | Lưu trên máy khách, không cần tài khoản | 2 |
| Chuyên mục của bài | Đếm chữ đặc trưng ("giảm giá", "hàng mới", "mẹo", "nghỉ Tết"), tên bài tính nặng hơn; người viết sửa được | 4 |
| Gắn sản phẩm vào bài | So hashtag, tiêu đề, nội dung với danh mục và tên món; tính lại mỗi lần khách mở bài | 4 |
| Bài liên quan | Có chung hashtag, rồi cùng chuyên mục, rồi mới nhất | 4 |
| Cảnh báo sắp hết hàng | So tồn kho với ngưỡng của từng món | 3 |

Tất cả chạy bằng SQL và Java, miễn phí, không cần dịch vụ AI. Khi shop chưa có đơn, "hay mua cùng" và "bán chạy" chưa có
dữ liệu nên khối đó tự ẩn hoặc dùng tiêu chí còn lại.

## Giai đoạn 5 — Chạy thử trước khi mở

Sao lưu và thử khôi phục, giới hạn số lần đăng nhập và tra cứu, cookie an toàn, chạy thử trọn một đơn, hướng dẫn chủ shop.

## Để sau

Flash sale, tự đối soát chuyển khoản, chat, hiệu ứng theo mùa.
