# Kế hoạch phát triển — Gia Dụng Trâm Ank

> Làm lần lượt từ trên xuống, xong giai đoạn nào kiểm tra giai đoạn đó. Không gắn ngày.
> Mục tiêu gần nhất: có bản chạy được để cho chủ shop xem trực tiếp.

## Quyết định đã chốt

| Việc | Quyết định |
|---|---|
| Tên | Gia Dụng Trâm Ank |
| Mô hình bán hàng | Một cửa hàng bán nhiều ngành hàng. Chủ shop có thể phân quyền cho nhân viên cùng vận hành. |
| Cơ sở dữ liệu | Giữ SQL Server. Đơn hàng, tồn kho, tiền cần transaction; đổi sang MongoDB phải viết lại gần hết phần lưu trữ |
| Khách hàng | Phần lớn dùng điện thoại, ở quê ⇒ thiết kế cho điện thoại trước, chữ to, ít ô nhập, không bắt nhập email |
| Kiểu trang chủ | "Làn đi chợ" (xanh lá, hồng, vàng, dải đan), chọn ngày 2026-12-23. Màu và chữ ở `THUONG_HIEU_VA_NOI_DUNG.md` |
| Phí ship | Không cố định. Shop báo từng đơn, có thể miễn phí |
| Điện thoại, Zalo, tài khoản ngân hàng | Để trống tới khi chủ shop đồng ý và đưa số thật. Không điền số giả |
| Học từ web khác | Chỉ mượn cách bố cục và ý tưởng; không chép mã, ảnh, chữ, logo |
| Bố cục Huy Hoàng Mobile | Trang chi tiết, danh sách tin và trang bài được theo sát bố cục (chủ dự án tự làm trang đó); màu, chữ, mã vẫn là của HomeStore |
| Nhóm hàng | 12 nhóm lớn, khoảng 60 nhóm con |
| Lượng đăng | 10–20 món mỗi ngày, có cả đồ tươi ⇒ đăng món phải nhanh |
| Ảnh và món mẫu | Chỉ để xem thử trên máy; giá, tồn kho, thông số của món mẫu phần lớn là số đặt ra, phải bỏ trước khi mở bán |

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
6. Giao hàng và đổi trả có mẫu điền tại `/admin/shop/policies`. Khi chủ shop công bố thì hiện ở chân trang và checkout. Nội dung bảo vệ thông tin khách đang chờ chủ shop chốt.
7. ✅ Trang chi tiết: ảnh, giá, tồn, nút gọi và Zalo to, món liên quan, món vừa xem. Đã duyệt 2026-12-24.
8. ✅ Tốc độ: tải dần khi cuộn, ảnh tải lên tự thu nhỏ thành 3 cỡ.

## Giai đoạn 3 — Quản trị cho người không rành máy tính

1. ✅ Thêm sản phẩm trên điện thoại: chụp ảnh, nhập tên, giá, số lượng là đăng được. Cân nặng và kích thước có ô riêng để tính ship.
2. ✅ Tải ảnh thật: kiểm tra nội dung tệp, đặt tên ngẫu nhiên, không nhận SVG, tự tạo các cỡ ảnh.
3. ✅ Đơn hàng: việc cần làm ngay nằm trên cùng.
4. ✅ Bảng số liệu: doanh thu không tính đơn hủy, đơn chờ, hàng sắp hết, bán chạy.
5. ✅ Banner có ngày bắt đầu, ngày kết thúc và ảnh riêng cho điện thoại; có sẵn 8 ảnh minh họa để chọn. Đã duyệt 2026-12-24.
6. ✅ Thông tin shop và ảnh mã QR nhận tiền do shop tự làm rồi tải lên; lưu trong database thay cho trình duyệt. Đã duyệt 2026-12-24.
   Không gợi ý phí ship: shop tự báo phí cho từng đơn (chủ dự án chốt 2026-12-24).
7. ✅ Công tắc **"Cho đặt hàng"**: tắt thì web chỉ giới thiệu sản phẩm kèm nút gọi và Zalo (xem `PHAP_LY_VAN_HANH.md`).
   Đã duyệt 2026-12-24.
8. ✅ Giảm giá: tạo đợt có tên, ngày bắt đầu, ngày kết thúc; chọn mức chung rồi sửa từng món; máy gợi ý hàng bán chậm;
   chép sẵn bài đăng Facebook. Khách thấy khu giảm giá ở trang chủ, trang riêng, nhãn trên món (chờ duyệt).

## Giai đoạn 4 — Tin tức và tìm trên Google

1. ✅ Bài viết, hẹn ngày đăng, hashtag và món tự tìm theo bài. Ảnh giữa bài và chuyên mục. Đã duyệt 2026-12-24.
2. ✅ Đường dẫn chuẩn, dữ liệu có cấu trúc, sitemap, ảnh chia sẻ Facebook (chờ duyệt). Khi có tên miền: đặt
   `HOMESTORE_SITE_URL`, build lại, rồi gửi sitemap cho Google Search Console.

## Giai đoạn 5 — Bán nhiều ngành hàng

1. **Danh mục và tìm kiếm.** Đã có chọn nhiều thuộc tính, gợi ý món, tìm SKU và lịch sử trên thiết bị. Đã áp dụng chất liệu, kích thước và loại bếp cho Nồi, Chảo. Tiếp tục chuẩn hóa thông số các nhóm bán sau. Đo câu tìm có kết quả, mở sản phẩm và thêm giỏ để ưu tiên từ đồng nghĩa. Chỉ tổng hợp cụm từ phổ biến sau khi lọc chuỗi có khả năng chứa thông tin cá nhân.
2. **Đăng hàng và nhập thêm.** Đã có dán bảng Excel, ghép ảnh, giá và tồn theo từng loại rồi tạo món ẩn. Phiếu nhập tra SKU, xem trước số lượng và cộng tồn có chống gửi trùng. Màn Kho theo SKU đã gợi ý lượng nhập từ số bán, ngày chờ hàng và tồn khả dụng. Chủ shop chốt số ở phiếu nhập. Có tra mã phiếu, xuất tồn và đổi giá theo lô.
3. **Hộp thư và trang chủ.** Đã có trao đổi nhiều lượt, khay phản hồi cần xử lý, nháp trang chủ trên máy chủ theo tài khoản và mở lại bố cục từng công bố. Phân việc và hẹn giờ áp dụng trang chủ có thể bổ sung khi có nhu cầu.
4. **SEO và Shopping.** Đã có sitemap, canonical, dữ liệu cấu trúc và nguồn XML cho Merchant Center. Khi vận hành public, xác minh tên miền trong Search Console và Merchant Center. Kiểm tra chính sách giao hàng, đổi trả, ảnh, mã định danh có thật và sự khớp giá, tồn trên trang đích. Ưu tiên trang danh mục có nhu cầu tìm rõ ràng; các bộ lọc tùy biến và câu tìm nội bộ không vào sitemap.
5. **Số liệu.** Dùng bảng bán chạy theo ngày, 7 ngày và 30 ngày cùng lượt mở trang món để chọn hàng cần xem lại. Báo cáo nguồn truy cập, khách duy nhất và chuyển đổi theo kênh cần cấu hình công cụ đo trên tên miền thật. Số bấm, số bán và lượng tồn được trình bày riêng.
6. **Sản phẩm được quan tâm và món đã lưu.** Ô tìm ưu tiên lượt mở từ kết quả tìm kiếm, sau đó đến lượt xem trong 7 ngày. Món yêu thích lưu trên trình duyệt. Sitemap sinh từ hàng đã công bố của cửa hàng.

## Việc vận hành còn thiếu sau khi rà vai người bán

1. **Giao và in đơn.** Đã có hãng giao, lưu mã vận đơn, phiếu A4 và bàn giao một lượt tối đa 30 đơn. Chủ shop nhập mã do hãng cấp. Kết nối tạo vận đơn và đồng bộ tiến trình với các hãng là bước riêng.
2. **Đổi trả sau giao.** Chi tiết đơn đã giao có phiếu theo món và số lượng, kiểm hàng để cộng lại tồn đúng SKU, xuất SKU đổi và ghi số tiền shop đã hoàn từng phần. Shop thực hiện hoàn tiền và giao hàng đổi theo cách đang vận hành.
3. **Đối soát.** Có bộ lọc đơn đã giao đang chờ tiền COD. Xác nhận giao hàng và nhập số tiền hãng chuyển là hai bước độc lập. Đối soát báo thiếu hoặc thừa, trừ tiền hoàn và xuất Excel. Shop ghi số tiền từ bảng kê hãng hoặc sao kê ngân hàng.
4. **Mua hàng và kiểm kê.** Kho theo SKU đã có hồ sơ nhà cung cấp, giá nhập theo lô và phiếu kiểm có bước xem chênh lệch trước khi ghi tồn. Báo cáo biên lợi nhuận theo giá vốn là bước riêng.
5. **Đơn ngoài website.** Đã có nút tạo đơn quản trị cho Điện thoại và Zalo. Đơn đã chốt phí giao vào Chờ gửi, trừ tồn theo SKU và vào báo cáo và đối soát. Khi mở bán cần kiểm tra khôi phục bản sao lưu.
6. **Báo cáo doanh thu.** Số liệu hiển thị tiền hàng, tiền đã hoàn và doanh thu ròng theo kỳ. Tiền hàng tính theo ngày đặt, khoản hoàn tính theo ngày chốt phiếu. Cả ba số đã loại phí giao hàng.
7. **Hàng hoàn do giao thất bại.** Đơn ở mục Hàng hoàn từ lúc shop báo giao thất bại tới khi hàng về và đã kiểm. Chỉ hàng còn bán được nhập lại theo SKU. Kết quả kiểm giữ riêng số hỏng và số thiếu.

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
| Gợi ý món nên giảm giá | Đã đăng từ 14 ngày, tồn kho nhiều hơn 2 lần số bán 30 ngày qua, chưa nằm trong đợt giảm nào; món đang giữ nhiều tiền hàng nhất đứng trước | 3 |
| Cảnh báo sắp hết hàng | So tồn kho với ngưỡng của từng món | 3 |

Tất cả chạy bằng SQL và Java, miễn phí, không cần dịch vụ AI. Khi shop chưa có đơn, "hay mua cùng" và "bán chạy" chưa có
dữ liệu nên khối đó tự ẩn hoặc dùng tiêu chí còn lại.

## Các đợt nâng cấp giao diện và đăng hàng

Làm lần lượt, xong đợt nào chờ chủ dự án duyệt đợt đó.

| Đợt | Nội dung | Trạng thái |
|---|---|---|
| 1 | 12 nhóm hàng, 20 món mẫu có ảnh, trang chi tiết mới, thông số theo nhóm, lời cam kết | Xong 2026-12-24 |
| 2A | Thẻ món hai nút, Mua ngay mở thẳng trang đặt hàng, 8 ô danh mục, 6 khối nhóm hàng, nút hỗ trợ, thêm 35 món mẫu | Xong 2026-12-24, chờ duyệt |
| 2B | Đếm lượt xem; 6 khối tự xếp theo mua và xem 30 ngày, ghim được; Bán chạy tuần này, tháng này; trang quản trị "Trang chủ" lưu trong database; menu danh mục mới; banner lớn và 2 banner đứng; danh mục nhanh 2 dòng | Xong 2026-12-25, chờ duyệt |
| 3A | Trang tin bố cục mới, ảnh danh mục ngay trong form, mọi ảnh thành WebP, trang Danh mục, Hãng, Khách hàng cho điện thoại | Xong 2026-12-25, đã duyệt. Chưa thử ảnh HEIC trên iPhone thật |
| 3B | Tài khoản quản trị và phân quyền (Quản trị viên, Bán hàng), nhật ký ai sửa giá, kho, hủy đơn, gộp khách theo số điện thoại, vá 4 lỗ hổng đăng nhập; trang "Hôm nay" đủ tình trạng đơn | Xong 2026-12-26, sửa theo góp ý 2026-12-27, chờ duyệt |
| 3C | "Vừa bán 1 cái", thông số theo nhóm con, đăng nhanh từ bài Facebook, đoán nhóm hàng theo tên, danh sách món mới, form shop chia phần, 2 banner trên trang hàng | Chưa làm. Bản giao việc cho Codex: `BAN_GIAO_CODEX.md` |
| 3D | Thử tải với 20.000 món, sao lưu tự động, chuyển sang SQL Server Express | Chưa làm |
| 4 | Tìm kiếm mạnh hơn (gợi ý nhóm, tìm nhiều, câu tìm không ra món), phần Google | Chưa làm |
| 5 | Chân trang 4 cột, trang chính sách; chưa có nội dung thì không hiện liên kết | Chưa làm |
| 6 | Giao diện Tết, bật từ khoảng 10/1 (mùng 1 là 6/2/2027) | Chưa làm |

Chủ dự án đã chốt:

- Nhiều chi nhánh: chưa làm. Khi mở chi nhánh thứ hai mới thêm bảng chi nhánh, kho theo chi nhánh, chi nhánh trên đơn và nhân viên.
- Ô "Đang có" gõ số nào là số đó. Trong lúc sửa mà khách vừa mua thì báo "vừa bán 1 cái", không tự cộng trừ, không có nút "Nhập thêm".
- Chỉ 6 khối nhóm hàng, mỗi khối một banner lớn. Bán chạy chỉ hiện khi có đơn thật.
- Chủ shop sửa được càng nhiều phần của trang khách càng tốt mà không phải đụng code.

## Giai đoạn 5 — Chạy thử trước khi mở

Sao lưu và thử khôi phục, giới hạn số lần tra cứu đơn, đặt hàng và đăng ký (đăng nhập đã xong ở đợt 3B), cookie an toàn, chạy thử trọn một đơn, hướng dẫn chủ shop.

## Để sau

Giảm giá theo giờ, mã giảm giá, mua nhiều giảm nhiều, tự đối soát chuyển khoản, chat, hiệu ứng theo mùa.

## Các nhóm việc trong bản local theo góp ý

1. **Trang chủ và danh mục.** Ba banner giữa, hai ảnh bên cạnh, ảnh cho nhóm Dụng cụ và tên Trâm Ank. Kiểm tra chỉnh danh mục con tại trang Danh mục.
2. **Danh sách hàng.** Cột lọc theo danh mục, giá, hãng, còn hàng, giảm giá và phân trang theo số. Thử cả điện thoại và máy tính.
3. **Tin tức, tài khoản, chân trang.** Ba bài mẫu có mục lục. Kiểm tra bố cục bài nổi bật, bài liên quan, đăng ký và ghi nhớ đăng nhập khách hàng.
4. **Giỏ và đặt hàng.** Chọn một phần giỏ, lưu ghim giao hàng, hiển thị khối đơn bám khi cuộn trên máy tính. QR hiện sau khi shop nhận đơn và báo phí, khi đã cấu hình thông tin nhận tiền.
5. **Tương tác và gợi ý.** Hỏi đáp, đánh giá, gửi tin cho shop và duyệt/trả lời trong quản trị. So gợi ý từ giỏ với các món tương tự. Hàng cũ ở trạng thái ẩn.
6. **Việc cần chốt tiếp.** Thử quét QR thật do chủ shop cấp. Tạo mã theo đơn và tự đối soát cần chọn dịch vụ thanh toán. Hoàn thiện dữ liệu hàng thật, trang chính sách và khôi phục bản sao lưu trước khi mở bán.
