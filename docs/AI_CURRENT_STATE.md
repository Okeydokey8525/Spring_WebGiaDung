# AI_CURRENT_STATE

> File ghi nhận các mốc đã kiểm chứng. Xem mốc mới nhất trước.

## Cột số lượng, chân thư và nhận diện tài khoản

- Bảng sản phẩm trong thư chủ shop và khách có ba cột, số lượng căn giữa. Chân thư lấy địa chỉ, giờ bán, số điện thoại, Zalo, Messenger, Facebook, email hỗ trợ và các liên kết công khai từ cài đặt shop. Link nội bộ cần origin HTTPS, và link chính sách chỉ có sau công bố.
- Kiểm hai mẫu ở 760 và 360 px, không có cuộn ngang. Backend đạt 449/449 bài. Next typecheck, build và ESLint tệp tài khoản đạt.
- Sau khi nạp lại website chính, kiểm chữ cái đầu trên trang tài khoản ở 1440 và 390 px. Nhận đơn vẫn tắt và hai chính sách vẫn là bản nháp, giữ nguyên nội dung.

## Chi tiết đơn trong thư và cấu hình chân trang

- Website chính đang chạy V47. Trước khi áp dụng đã kiểm bản sao lưu `HomeStoreDb-before-footer-20261230-112742.bak`. Nhận đơn vẫn tắt, hai bản nháp giữ nguyên nội dung. Thông tin minh họa chỉ dùng để thử trên bản sao.
- Bản sao tạo đơn `HS-20261230-B02220` gồm hai dòng, tiền hàng 282.000 đồng. Gmail nhận đúng một thư mỗi vai. Đã đọc cả bản HTML và văn bản của từng thư để kiểm tra đơn giá, thành tiền và tổng tiền. Tra đơn bằng mã và đúng số điện thoại trả đủ hai dòng, số khác bị từ chối.
- Chủ shop chỉnh chân trang tại `/admin/shop#chan-trang`. Thử lưu nội dung qua API trên bản sao, kiểm payload công khai và từ chối giao thức không hợp lệ. Footer thư chỉ hiện thông tin liên hệ đã điền và chỉ đưa link chính sách công khai khi có tên miền HTTPS.
- Kiểm lại chân trang ở 1440 và 390 px, mở được các trường chỉnh trong quản trị và không có link chính sách nháp trên trang chính. Backend đạt 449/449 bài. Next build, typecheck và ESLint các tệp chân trang đã sửa đạt.

## Giao diện email đơn hàng

- Website chính dùng V46 để gửi thư HTML và văn bản tới chủ shop và khách có nhập email trên đơn web. Bản sao tạo đơn COD `HS-20261230-D093C7` và gửi hai mẫu vào Gmail thử. Hai thư đều xuất hiện trong Hộp thư đến. Gửi lại checkout chỉ trả đơn cũ, mỗi loại có đúng một lần giao SMTP. Kiểm tra hiển thị mẫu ở 760 và 360 px không có cuộn ngang.
- Website chính vẫn tắt nhận đơn, hai chính sách còn cùng nội dung bản nháp và không có phiên bản công khai. Mã đơn thử chỉ tồn tại trên bản sao. Chờ tên miền HTTPS chính thức để hiện nút tra cứu hoặc mở quản trị trong thư.
- Backend đạt 449/449 bài. Next build, typecheck và ESLint tệp checkout đạt. Bản Next đang chạy tải được gói checkout mới.

## Gmail cá nhân nhận thông báo đơn mới

- Website chính chạy V45 sau khi kiểm tra bản sao lưu `HomeStoreDb-before-gmail-order-20261230-110144.bak`. Thông báo đơn mới dùng chính hộp thư Gmail xác thực SMTP. API xác nhận nhận đơn vẫn tắt và hai bản nháp giao hàng, đổi trả giữ nguyên nội dung. Danh sách chính sách công khai rỗng.
- Bản sao SQL tạo một đơn COD `HS-20261230-B78E00`. Gửi lại cùng khóa trả đúng đơn cũ, chỉ có một thư và Gmail nhận ở lần đầu. Đã tìm thấy thư trong Hộp thư đến. Đã đóng nhận đơn lại trên bản sao và xác nhận mã đơn này không có trong cơ sở dữ liệu chính.
- Backend đạt 447/447 bài trên `HomeStoreTestDb`.

## Thông báo đơn và rà trải nghiệm mở bán

- Local đã áp V44 từ bản sao lưu `HomeStoreDb-before-order-alerts-20261230-100237.bak`. Nhận đơn web vẫn tắt, hai chính sách còn là bản nháp. SMTP Gmail cá nhân đã được bật trên local. Người dùng đã xác minh email trên tài khoản thử và xác nhận thư thử cảnh báo vào Hộp thư đến. Tài khoản thử đã được khóa sau khi kiểm tra. Email tài khoản chủ shop local giữ nguyên.
- Backend đạt 447/447 bài. Luồng QA theo khách vãng lai, khách mua, chủ shop và các quyền Hàng hóa, Tin tức, Đơn hàng, Số liệu đã chạy qua. Đơn web gửi lại giữ một thư tới địa chỉ xác minh trên SMTP thử. Đã thử thư cảnh báo riêng và rà mua hàng trên hai chiều rộng.
- Đo chín trang công khai trước/sau và thăm dò 17 trang quản trị trên Edge 1440×900 và 390×844. Không thấy tràn ngang trong tập đo. [Kết quả và việc còn lại](RA_SOAT_THONG_BAO_XEP_HANG_HIEU_NANG.md).

## Thông báo bảo mật qua email

- `/admin/security` cho chủ shop hoặc nhân viên tự xác minh địa chỉ đăng nhập sau khi dùng MFA. V43 ghi thư cấp mã, hoàn tất khôi phục và đăng nhập bằng mã dự phòng nếu địa chỉ đã xác minh trước sự kiện. Thư cảnh báo không chứa mã hoặc khóa. Sự kiện được lưu cùng giao dịch rồi gửi lại có giãn cách khi SMTP lỗi.
- Backend đạt 446/446 bài trên `HomeStoreTestDb`. Next typecheck, build và ESLint các tệp thay đổi đạt. Edge 1440×900 và 390×844 trên bản sao SQL đã xác minh hộp thư thử, nhận thư cấp mã và hoàn tất. Máy chủ SMTP loopback từ chối thử một lượt với lỗi tạm thời. Hệ thống gửi lại thành công và đã kiểm nội dung thư không chứa mã hoặc khóa.
- Local đã áp V43 sau khi kiểm bản sao lưu `HomeStoreDb-before-security-email-20261230-093714.bak`. SMTP thật chưa cấu hình và email chủ shop chưa xác minh. API xác nhận nhận đơn tắt và hai chính sách ở bản nháp. [Hướng dẫn vận hành](KHOI_PHUC_TAI_KHOAN_QUAN_TRI.md).

## Khôi phục xác thực hai lớp sau xác minh danh tính

- Khi mất cả điện thoại và mã dự phòng, người vận hành SQL có thể cấp mã theo hồ sơ đã xác minh. Mã có hiệu lực 15 phút. Tài khoản cần mật khẩu hiện tại và phải xác nhận mã từ điện thoại mới trước khi đăng nhập lại. Lịch sử cấp và hoàn tất hiển thị tại `/admin/security`. [Quy trình vận hành](KHOI_PHUC_TAI_KHOAN_QUAN_TRI.md).
- Backend đạt 445/445 bài trên `HomeStoreTestDb`, Next build, typecheck và ESLint phần sửa đạt. Edge 1440×900 và 390×844 trên bản sao SQL kiểm cấp thật qua thủ tục SQL với hồ sơ giả lập, từ chối mã cũ, ghép điện thoại mới và lưu nhật ký. Quyền SQL runtime bị từ chối khi trực tiếp gọi thủ tục cấp mã.
- Local đã áp V42 sau khi xác minh sao lưu `HomeStoreDb-before-verified-mfa-reset-20261230-092054.bak`. Không áp dụng đặt lại cho chủ shop thật. API xác nhận nhận đơn đang tắt, có hai bản nháp và không có bản chính sách công bố.

## Xác thực hai lớp cho chủ shop và nhân viên

- Mỗi tài khoản `ADMIN` hoặc `STAFF` có thể bật tại `/admin/security`. Khi bật, mật khẩu mở thử thách xác thực 5 phút. Ứng dụng xác thực tạo mã 6 chữ số. Khi mất điện thoại, dùng một trong tám mã khôi phục rồi cài lại trên thiết bị mới. Cài lại cấp bộ mã mới và thu hồi phiên khác.
- Kiểm tra toàn bộ 443 bài backend trên `HomeStoreTestDb`, Next build, typecheck và ESLint các tệp frontend sửa. Edge 1440×900 và 390×844 kiểm bằng tài khoản thử trên bản sao SQL, gồm QR, bước đăng nhập thứ hai, khôi phục, ghép lại và từ chối mã dự phòng cũ. Mã ứng dụng trong thử nghiệm do công cụ kiểm thử tạo.
- Local đã áp V41 sau khi xác minh sao lưu `HomeStoreDb-before-mfa-20261229-193142.bak`. Tài khoản chủ shop local truy cập được màn hình và có thể tự bật. Đã xác nhận từ API rằng nhận đơn đang tắt và có hai bản nháp chưa công bố. Còn cần kiểm lại HTTPS và cài đặt trên hạ tầng công khai.

## Gia cố thanh toán và chuẩn bị mở bán

- Local đã chạy Next.js 16.5.3 và Spring Boot 4.1.4. Migration V40 áp dụng sau khi kiểm bản sao lưu `HomeStoreDb-before-hardening-20261229-190438.bak`. SQL Server và API lắng nghe loopback.
- Checkout kiểm quyền sở hữu khi thử lại. Tra đơn khách trả dữ liệu rút gọn. Đăng ký, đăng nhập, checkout và tra đơn có ngưỡng trong tiến trình. Lớp giới hạn chung, MFA và giám sát sự cố cần triển khai và xác minh trên hạ tầng công khai.
- Chủ shop xác nhận mật khẩu khi đổi dữ liệu nhận tiền. QR VietQR được đọc và so số tài khoản, ghi lại PNG và chỉ phục vụ ảnh đang cấu hình. Nhật ký lưu người và thời điểm thay đổi. QR thử đã hiện trên đơn chuyển khoản ở Edge 1440 và 390 px. Local chưa có tài khoản hoặc QR thật.
- Backend đạt 440/440 bài. Next build và typecheck đạt. npm audit không báo lỗ hổng đã biết trên cây hiện tại. OSV không trả kết quả khớp khi quét 104 tọa độ Maven runtime. Báo cáo sáu kỳ và Excel đối soát đã kiểm lại local. Nhận đơn vẫn tắt và hai chính sách vẫn là bản nháp.
- Đã đối chiếu tài liệu pháp lý ở [Rà soát mở bán](RA_SOAT_MO_BAN.md). Hồ sơ của shop và cấu hình hạ tầng công khai còn chờ xác minh.

## Hàng mẫu và chính sách trước mở bán

- Local đã tắt nhận đơn và ẩn 11 món mẫu (12 SKU). Đã ẩn 12 bài có nội dung “Bài mẫu để xem giao diện” và giữ dữ liệu bài để chỉnh tiếp. Sau khi rà, còn 55 món và 3 bài công khai. SQL, danh mục, tìm kiếm tin, chi tiết và sitemap đã được kiểm tra.
- V39 hỗ trợ ẩn bài độc lập với ngày đăng và thêm hai chính sách giao hàng, đổi trả. Chủ shop nhập ở `/admin/shop/policies`. Lưu nháp giữ nguyên bản công bố. Chỉ bản công bố có trang khách, liên kết chân trang, checkout và sitemap. Hai nội dung local đang trống.
- Đã kiểm tra 439/439 bài backend, Next build, typecheck, ESLint các tệp sửa và luồng điền, lưu nháp, công bố, ẩn trên Edge máy tính lẫn điện thoại với bản sao SQL. Bản sao lưu local `HomeStoreDb-before-launch-cleanup-20261229-174807.bak` đã qua kiểm tra checksum.

## Nhận và kiểm hàng hoàn do giao thất bại

- Trong chi tiết đơn đang giao, báo giao thất bại đưa đơn vào mục Hàng hoàn, lưu vận đơn và đóng giao hàng. Xác nhận hàng đã về mở phần đếm theo SKU. Cả hai bước giữ nguyên tồn.
- Chốt kiểm khóa đơn, xác thực đủ dòng và nhập lại lượng còn bán được theo biến thể gốc trong cùng giao dịch với phiếu V38. Phiếu lưu hàng hỏng, ghi chú, người và thời điểm mỗi bước. Số thiếu là số đã gửi trừ số còn bán được và số hỏng. Gửi lại cùng nội dung giữ một lần cập nhật kho.
- Đã chạy 437/437 bài backend trên `HomeStoreTestDb`. Next build và typecheck đạt. ESLint các tệp sửa không có lỗi, còn cảnh báo phụ thuộc hook có sẵn ở danh sách đơn. Edge 1440×900 và 390×844 kiểm luồng hai SKU trên bản sao: nhập lại 3 món, ghi 1 món hỏng và 1 món thiếu. Local đã áp V38 sau khi kiểm checksum bản sao lưu `HomeStoreDb-before-failed-delivery-20261229-135741.bak`, trang Hàng hoàn và API đọc trả kết quả thành công.

## Báo cáo tiền hàng, tiền đã hoàn và doanh thu ròng

- `/admin/sales` hiển thị tiền hàng sau giảm giá, tiền đã hoàn, doanh thu ròng và số so kỳ trước. Bảng theo ngày hoặc tháng tách ba số và biểu đồ thể hiện doanh thu ròng, kể cả ngày chỉ có khoản hoàn.
- Tiền hàng tính ngày đặt đơn đã nhận. Khoản hoàn tính theo ngày hoàn tất phiếu, chuyển thời điểm UTC từ V34 sang ngày Việt Nam. Chỉ lấy số hoàn đã chốt, gồm hoàn một phần. Phí giao, đơn hủy và phiếu đổi hàng nằm ngoài phép tính.
- Backend đạt 436/436 bài trên `HomeStoreTestDb`. Next build, typecheck và ESLint phần báo cáo đạt. Edge 1440×900, 390×844 và 320×720 đọc báo cáo trên bản sao SQL. Đơn thử có tiền hàng 285.000 đồng, phí giao 30.000 đồng và hoàn 50.000 đồng. Doanh thu ròng tăng 235.000 đồng, ghi lặp phiếu giữ nguyên tổng.

## Đã giao, chờ tiền COD

- Chi tiết đơn COD xác nhận giao hàng độc lập với nhận tiền. Mục Đã giao và bộ lọc `awaitingCod=true` của Đối soát giúp tìm các đơn đã giao có thanh toán COD đang chờ hoặc lỗi.
- Từ khi bàn giao, Đối soát nhận tổng COD thực nhận trước hoàn và mã tham chiếu. Nếu phí giao đã chốt, hệ thống cập nhật thanh toán trong cùng transaction với bản ghi đối soát. Nhận đủ trở lên ghi đã thanh toán và vẫn báo thừa nếu có. Sửa số đã nhập xuống dưới tổng đơn đưa thanh toán về chờ. Tồn và trạng thái giao giữ nguyên khi ghi tiền. Dùng bảng V35 hiện có.
- Đơn đã giao chờ COD có thể lập phiếu và kiểm hàng đổi trả. Phiếu hoàn chờ ghi đủ COD trước khi chốt. Phiếu đóng gói in lại sau giao hiển thị trạng thái chờ COD và bỏ số thu hộ. Màn tra đơn của khách không hiện nhãn chưa trả tiền cho khoản đang chờ hãng.
- Backend đạt 434/434 bài trên `HomeStoreTestDb`. Build và typecheck frontend đạt. ESLint gặp lỗi effect có sẵn của trang cấu hình thanh toán và cảnh báo hook ở danh sách đơn. Edge 1440×900 và 390×844 trên bản sao SQL xác nhận đơn COD 125.000 đồng đã giao vẫn chờ, ghi 110.000 đồng báo thiếu 15.000 đồng, ghi đủ chuyển đã thu và gửi lại giữ nguyên bản ghi. Đã thử in lại và tra đơn từ màn khách. Local đọc được bộ lọc mới.

## Tạo đơn Điện thoại và Zalo

- `/admin/orders/new` cho tìm SKU hoặc tên món, chọn số lượng, người nhận, địa chỉ, phí giao và COD hoặc chuyển khoản. Giá bán lấy từ cùng phép tính khuyến mãi của giỏ hàng. Nếu giá khác giá đã chọn, admin cần tìm lại SKU và cập nhật dòng.
- V37 gán nguồn WEB cho đơn cũ và lưu PHONE/ZALO cho đơn tạo tay. `order_manual_requests` ghi mã gửi lại và người lập; mã này tách khỏi `checkout_key` của khách.
- Đơn tạo tay đã chốt phí, vào trạng thái `CONFIRMED` và chờ thanh toán. API kiểm tồn khả dụng dưới khóa, trừ đúng số lượng SKU và giữ nguyên lượng đang giữ. Phí giao có trong tổng phải trả, tiền hàng vào báo cáo theo cùng quy tắc với đơn web đã nhận.
- Tạo tay vẫn dùng được khi shop tạm ngưng nhận đơn trên website. Đơn đi qua giao hàng, đối soát và hủy/đổi trả hiện có.
- Backend đạt 433/433 bài trên `HomeStoreTestDb`. Next build và typecheck đạt, ESLint các tệp sửa không có lỗi và còn một cảnh báo phụ thuộc hook ở danh sách đơn. Trên Edge 1440×900 và 390×844, đã tạo một đơn Điện thoại COD 385.000 đồng và một đơn Zalo chuyển khoản 95.000 đồng. Báo cáo ngày tăng 2 đơn và 450.000 đồng tiền hàng, đối soát có đủ tổng gồm phí ship, hai SKU trừ đúng 3 và 1 món. Thử ghi trên bản sao dữ liệu. Local đã áp dụng V37 và đọc được trang sau khi xác minh bản sao lưu `HomeStoreDb-before-manual-orders-20261229-122649.bak`.

## Nhập theo lô và kiểm kê theo SKU

- Kho theo SKU có Nhà cung cấp, Phiếu nhập và Kiểm kê. Hồ sơ ngừng dùng vẫn có tên trên phiếu cũ. Nhà cung cấp đang dùng mới được chọn khi lập phiếu nhập.
- Phiếu nhập hỗ trợ dán SKU, số lượng và giá nhập một đơn vị. Có thể nhập giá ở màn xem trước nếu bảng dán chỉ có hai cột. V36 lưu giá trên dòng và nhà cung cấp trên mã phiếu. Giá bán quản lý ở màn riêng. Phiếu nhập cũ hiện giá nhập để trống.
- API lô nhập kiểm tra đủ dòng rồi ghi trong một transaction. Gửi lại cùng mã và nội dung trả kết quả đã lưu. Mã cũ từ luồng nhập từng SKU được giữ để tra cứu.
- Kiểm kê lấy tồn sổ, số giữ và số đếm để xem chênh lệch. Khi xác nhận, hệ thống khóa SKU và tồn, kiểm tra snapshot và ghi cả phiếu trong cùng transaction. Lịch sử lưu số trước, số đếm, chênh lệch, ghi chú và người ghi.
- Backend đạt 431/431 bài trên `HomeStoreTestDb`. Next build, typecheck và ESLint các tệp sửa đều đạt. Edge 1440×900 đã thử sửa nhà cung cấp, nhập hai SKU với giá 42.000 và 56.000 đồng, tra lại mã phiếu. Edge 390×844 đã xem trước chênh lệch +1 và −2, giữ tồn trước xác nhận, xác nhận và tra phiếu trên bản sao SQL. V36 có trên local, các API đọc và trang kho trả HTTP 200. Bản sao lưu `HomeStoreDb-before-stock-counts-20261229-120853.bak` đã qua kiểm tra checksum.

## Đối soát tiền đơn

- `/admin/orders/reconciliation` tra mã đơn COD và chuyển khoản bằng VND, lọc theo ngày đặt và kết quả, mở từ danh sách hoặc chi tiết đơn.
- V35 lưu mỗi lần nhập tổng đã nhận trước hoàn. Số nhận được đối chiếu thủ công theo sao kê ngân hàng hoặc bảng kê hãng giao. Đối soát cập nhật trạng thái thanh toán COD. Đơn chuyển khoản xác nhận thanh toán trong chi tiết đơn.
- `PaymentReconciliationRepository` trừ khoản hoàn đã ghi từ cả số cần giữ và số đã nhận. Đơn cũ đã đánh dấu thanh toán thiếu số thực nhận hiện “Chưa đối soát” sau khi chốt phí. Đơn hủy có số thực giữ dương hiện “Chờ hoàn”. Số nhận thiếu hoặc thừa hiện theo chênh lệch.
- Tệp `.xlsx` theo bộ lọc đang dùng, tối đa 10.000 đơn mỗi lượt. Ô tiền dùng kiểu số, mã tham chiếu dùng kiểu văn bản.
- Backend đạt 428/428 bài trên `HomeStoreTestDb`. Next build, typecheck và ESLint các tệp sửa đều đạt.
- Đã thử Edge 1440×900 và 390×844 trên bản sao SQL. COD nhận 315.000 đồng, hoàn 50.000 đồng và còn giữ 265.000 đồng. Chuyển khoản nhận 100.000 đồng trên tổng 115.000 đồng hiện thiếu 15.000 đồng. Tệp tải từ nút Xuất Excel đã được đọc lại để kiểm tra số, bộ lọc và tiêu đề. Local đã mở được màn đối soát sau khi kiểm bằng checksum bản sao lưu `HomeStoreDb-before-reconciliation-20261229-115445.bak`.

## Đổi trả từng món sau giao

- Chi tiết đơn đã giao tại `/admin/orders/{id}#doi-tra` cho phép lập phiếu theo dòng đơn và số lượng. Flyway V34 lưu phiếu, kết quả kiểm, SKU đổi, số tiền hoàn và người thao tác.
- `OrderReturnService` khóa đơn khi ghi. Phiếu chờ kiểm có thể hủy để trả lại số lượng có thể lập phiếu. Kiểm hàng chỉ cộng số còn bán được vào đúng biến thể đã mua. Xác nhận lặp cùng dữ liệu giữ một lần ghi kho hoặc ghi hoàn.
- Đổi cùng số lượng sang SKU còn tồn khả dụng hoặc ghi số tiền shop đã hoàn. Khoản hoàn tính theo giá đã trả của các món trong phiếu sau phân bổ giảm giá, không gồm phí giao. Chi tiết giữ lịch sử phiếu và cộng riêng tổng đã hoàn.
- Đã chạy 427/427 bài backend trên `HomeStoreTestDb`, Next build và ESLint cho các tệp TS/TSX sửa. Edge ở 1440×900 kiểm và hoàn 50.000 đồng, tồn SKU gốc tăng 1/2 món trả. Edge ở 390×844 kiểm một món ngoài tồn và xuất 1 SKU đổi. Thử ghi trên bản sao dữ liệu, sau đó xác nhận admin local đọc được mục đổi trả. Sao lưu local `HomeStoreDb-before-order-returns-20261229-110819.bak` đã qua kiểm tra checksum trước V34.

## Ghim giao hàng và giá trên thanh mua

- Nút mở bản đồ ở checkout dùng nhãn “Ghim vị trí giao hàng”. Ghim tiếp tục lưu tọa độ giao hàng của đơn.
- Thanh mua trên điện thoại ở trang sản phẩm hiển thị loại và giá hiện tại. Khi đổi loại, cả giá và loại cập nhật cùng với liên kết Mua ngay.
- Đã build, lint hai tệp TSX và kiểm tra Edge ở 320, 390 và 1440 px. Các cỡ 16, 20, 24 cm hiện giá tương ứng, Mua ngay chuyển đúng cỡ 24 cm, bản đồ ghim và bỏ ghim bằng vị trí mô phỏng.

## Sửa luồng mua sau khi rà trên hai màn hình

- Danh sách có lọc thuộc tính tính giá, tồn và thứ tự theo các biến thể khớp. `matchingVariantIds` là danh sách loại khớp, loại ưu tiên đứng đầu để mở `?loai=` và giới hạn chọn loại khi mua trực tiếp từ thẻ món.
- Giỏ giữ dấu tích theo ID giỏ trong `sessionStorage` của tab. Chỉ dùng dòng vẫn có trong giỏ và còn mua được. Trên màn nhỏ có thanh tạm tính và đặt các món đã chọn bám phía trên điều hướng dưới.
- Checkout chuẩn hóa số Việt Nam theo cùng quy tắc với API. Tập trung và cuộn về trường số điện thoại khi gửi số không hợp lệ, kèm lỗi ngay dưới ô.
- Kiểm tra 425/425 bài backend, Next build và ESLint của các tệp TS/TSX sửa. Edge ở 1440×900 và 390×844 đã tạo hai đơn thử SKU `TA-30338-3` giá 175.000 đồng trên bản sao kiểm thử. Quay lại và tải lại giỏ còn đúng một dấu tích, số sai được báo tại trường và lượt gửi có số sai không gọi API checkout; nút đặt hàng trên màn nhỏ giữ nguyên vị trí khi cuộn.

## Vận đơn, bàn giao và phiếu đóng gói

- Flyway V33 thêm hãng giao, mã vận đơn, phiên bản thông tin giao hàng và liên kết đợt bàn giao trên đơn. Đơn cũ mở được với các trường mới trống.
- `/admin/orders?tab=send` lọc đơn đã nhận chờ gửi. Hỗ trợ tìm theo vận đơn, chọn tối đa 30 đơn, gán hãng chung, điền mã từng đơn, lưu hoặc bàn giao cả lô. `/admin/orders/{id}` cũng có vận đơn và phiếu từng đơn.
- `OrderShipmentService` khóa đơn theo thứ tự ID rồi kiểm tra toàn bộ trước khi lưu. Chỉ bàn giao đơn đã nhận và chốt phí giao, yêu cầu mã nếu giao qua hãng. Đơn chuyển khoản chưa ghi nhận tiền yêu cầu xác nhận rõ. Lưu vận đơn giữ nguyên trạng thái, bàn giao chỉ chuyển sang `SHIPPED`; trạng thái thanh toán và tồn kho giữ nguyên. Đợt đã lưu có thể mở lại để in.
- `/admin/orders/packing` dùng dữ liệu đơn đã lưu, phiếu nội bộ khổ A4, mỗi đơn bắt đầu trên một trang. Bản in có địa chỉ, danh sách SKU, số lượng, hãng, mã vận đơn và số tiền thu hộ chỉ ở đơn COD đã chốt phí và còn chờ thanh toán.
- Đã chạy 425/425 bài backend trên `HomeStoreTestDb`, Next build, typecheck và lint tập tin thay đổi. Edge thử chọn hai đơn, gán hãng, mở xác nhận, xem phiếu và kiểm tra ở 390 px. PDF thử xuất 2 trang A4. Các thao tác ghi vận đơn và bàn giao được thử trên DB kiểm thử. Bản local đã sao lưu `HomeStoreDb-before-shipments-20261229-100839.bak` với checksum trước V33.

## Bàn làm việc người bán

- Flyway V32 bổ sung người lập dòng phiếu nhập, lịch sử và nháp trang chủ, danh sách món do người viết chọn, luồng trao đổi riêng và số liệu từ khóa theo ngày.
- `/admin/products/warehouse` xem tồn khả dụng theo SKU, lọc sắp hết, chọn thời gian chờ hàng, gợi ý lượng nhập từ đơn đã nhận trong 30 ngày và chuyển các SKU được tích sang phiếu nhập. Xuất tồn lọc được dưới dạng TSV. Đổi giá tối đa 50 dòng/lượt với giá kỳ vọng, khóa SKU và nhật ký, toàn bộ lô cùng giao dịch. Phiếu cũ có thể thiếu tên người thực hiện.
- `/admin` hiện số phản hồi chờ xử lý. `/admin/feedback` tìm khách/nội dung, xem trao đổi riêng và mở đơn gần nhất nếu có quyền đơn. Khách có thể viết tiếp một tin của chính tài khoản.
- `/admin/sales/search` tổng hợp số lượt tìm, không ra hàng, mở món và thêm giỏ sau khi mở từ kết quả. Dữ liệu bắt đầu từ lúc bật tính năng, chỉ hiện từ khóa tìm từ hai lần trong kỳ. Một số mẫu số điện thoại, email và địa chỉ phổ biến bị loại trước khi ghi.
- `/admin/homepage` lưu nháp theo tài khoản trên máy chủ, tiếp tục đọc nháp cũ trên trình duyệt. Lưu tối đa 20 bố cục từng công bố và nạp bản chọn vào trình sửa để xem rồi áp dụng. `/admin/articles` xem trước nội dung, chọn tới 8 món đang bán hoặc dùng gợi ý tự động.
- `/admin/products/google` đối chiếu đường dẫn với sitemap hiện tại và kiểm tra tên, ảnh, mô tả, giá bằng cùng logic nguồn Shopping. Merchant Center và Search Console vẫn cần xác minh riêng trên tên miền thật.
- Đã chạy 423/423 kiểm thử API trên `HomeStoreTestDb`, Next build và TypeScript thành công. Sao lưu `HomeStoreDb-before-seller-workspace-20261229-094604.bak` đã qua `RESTORE VERIFYONLY WITH CHECKSUM` trước khi nâng bản local. Edge kiểm tra luồng chuyển SKU sang phiếu nhập, xem trước giá, hộp thư chờ xử lý, xem trước bài, lịch sử bố cục và kho trên màn 390 px. Bản web local trả HTTP 200 cho các API admin mới với phiên chủ shop. Các thao tác ghi giá và nhắn tiếp được kiểm tra trên dữ liệu kiểm thử.

## Bộ lọc Nồi, Chảo và nhập hàng theo SKU

- Flyway `V30` điền mẫu thông số cho danh mục `noi`, `chao`. Kích thước biến thể cũ lấy từ tên loại có dạng rõ như `24 cm`. Các tổ hợp loại bếp đã ghi được tách thành lựa chọn, không suy ra loại bếp hoặc chất liệu của món thiếu thông số. Trang danh mục dùng ba nhóm Chất liệu, Kích thước và Loại bếp. Cỡ, giá, giảm giá và còn hàng được xét trên cùng một loại.
- `/admin/products/import` gom các dòng cùng tên thành một món mới đang ẩn. Hỗ trợ tối đa 50 dòng/lượt, 30 loại/món và 10 ảnh/món. Mỗi loại có SKU tùy chọn, ảnh, giá, tồn ban đầu và kích thước. Bảng cũ sáu cột vẫn được đọc.
- Mục **Nhập thêm theo SKU** chỉ cộng tồn, dùng cùng khóa tồn và nhật ký với thao tác thủ công. Flyway `V31` lưu mã phiếu và SKU cùng giao dịch cộng tồn. Gửi lại cùng số lượng trả kết quả cũ, còn đổi số lượng trên cùng mã phiếu và SKU trả lỗi. Từng SKU trong lô có kết quả riêng.
- Đã kiểm tra 419 bài backend trên `HomeStoreTestDb`, Next typecheck và build. Edge kiểm tra ba nhóm lọc trên dữ liệu xem thử, chọn 16 cm, gom hai loại có ảnh riêng và xem trước phiếu có một SKU đúng, một SKU thiếu. Thử ghi hàng, cộng tồn và gửi lại phiếu chạy trong cơ sở dữ liệu kiểm thử. Dữ liệu local đã áp V30/V31 sau bản sao lưu `HomeStoreDb-before-cookware-20261229-091206.bak`.

## Tìm kiếm nổi bật và món đã lưu

- Cửa hàng chỉ có một đơn vị vận hành. Nhân viên có thể thao tác bằng các quyền đã có.
- Ô tìm rỗng hiển thị lịch sử của trình duyệt và món nổi bật trong 7 ngày. `GET /api/v1/search/trending` xếp theo lượt mở từ kết quả tìm kiếm, sau đó theo lượt xem. Nếu chưa có lượt xem thì hiện món khám phá và không gắn nhãn Hot. Flyway `V29__count_product_search_opens.sql` bổ sung một cột đếm theo món/ngày trong `product_views`.
- Có thể lưu món từ ô gợi ý và mở lại ở `/wishlist` mà không cần đăng nhập. Danh sách vẫn lưu trên trình duyệt. `/sitemap.xml` đọc danh mục, sản phẩm đang công bố và bài tin từ máy chủ khi được yêu cầu. URL yêu thích, kết quả tìm và tham số nguồn truy cập không được đưa vào sitemap.
- Đã chạy **418/418** kiểm thử API, Next build và typecheck. Edge desktop và 390 px đã thử mở gợi ý Hot, lưu món, mở lại khi chưa đăng nhập và ghi nhận lượt mở từ kết quả tìm kiếm. Sitemap HTTP 200 và đủ 66 URL sản phẩm đang công bố trong dữ liệu local.

## Bản local 2026-12-28 — danh mục và vận hành shop

- `GET /api/v1/products` nhận nhiều tham số `attribute` và tùy chọn `includeFacets=true`. Giá trị cùng thuộc tính dùng OR, khác thuộc tính dùng AND. Khi chọn thuộc tính, giá, giảm giá và tồn kho cùng kiểm trên một biến thể; thuộc tính chung của món được dùng nếu không có biến thể đang bán nào gán riêng thuộc tính đó. Số cạnh lựa chọn đếm theo phạm vi danh mục, câu tìm, hãng, giá và tồn trước khi áp bộ lọc thuộc tính. Danh sách gợi ý giới hạn 160 giá trị.
- Tìm kiếm nhận SKU chính xác, tên biến thể và thông số. Ô tìm gợi ý món từ API và lưu tối đa 8 câu đã chọn hoặc gửi, riêng trên trình duyệt; có nút xóa. Không gửi lịch sử thiết bị vào backend.
- `/admin/products/import` nhận dữ liệu dán theo cột Excel, ghép ảnh local theo tên tệp, gợi ý danh mục qua API sẵn có và tạo từng dòng hợp lệ ở trạng thái ẩn. Giới hạn 50 món/lượt, một loại cho mỗi dòng ở bản đầu. Món đã tạo được đánh dấu để khi thử lại chỉ gửi các dòng chưa xong. Tồn kho đi qua cùng API trên màn Đăng món.
- `/admin/homepage` kéo thả các phần giữa bố cục và kho khối, có nút cho màn cảm ứng và bàn phím. Bản nháp lưu theo tài khoản trên trình duyệt. `/home-preview` kiểm quyền rồi render lại các khối storefront theo bố cục và nhóm được chọn; số bán chạy dùng dữ liệu đã công bố, tin hỗ trợ không gửi từ bản xem trước. Chỉ «Áp dụng lên trang chủ» cập nhật cấu hình máy chủ.
- `/admin/sales` có kỳ hôm nay, 7 ngày, 30 ngày và các kỳ lịch sẵn có. Bảng bán chạy lấy từ đơn đã được shop nhận. Bảng xem nhiều đếm lượt mở trang chi tiết của món đang bật, không phải số khách duy nhất. Trang chủ có thêm kỳ hôm nay nếu đủ số món theo ngưỡng cấu hình.
- `/admin/feedback` lọc loại phản hồi và trạng thái trước khi phân trang. `/merchant-feed.xml` cần `HOMESTORE_SITE_URL` HTTPS, dùng cùng giá đang có hiệu lực, tồn kho và đường dẫn chọn đúng loại như chi tiết. Bỏ món thiếu mô tả, ảnh hoặc giá. API tạm trả 503 khi shop ngưng nhận đơn. Không có tài khoản Merchant Center hay Search Console được kết nối trong đợt này.
- Kiểm tra ngày 2026-12-28: **417/417** bài kiểm thử API trên `HomeStoreTestDb`, Next typecheck và build thành công. Edge xác nhận bộ lọc trên 66 món, gợi ý và xóa lịch sử tìm, kéo thả và mở lại nháp, phiên khách nhận 404 ở trang xem trước, màn kiểm tra bảng nhập và số liệu hôm nay. Lô kiểm tra trên trình duyệt không được gửi lưu. Hàm tạo feed được chạy với tên miền kiểm thử và dữ liệu local, XML đọc được 64 biến thể.

## 0. Bản local theo góp ý giao diện và giỏ hàng

- Tên hiển thị **Gia Dụng Trâm Ank**. Dữ liệu xem thử nằm trong `HomeStoreDb`, nạp bằng `infrastructure/seed-storefront-preview.ps1`.
- `/products?page=2` lấy trang thứ hai, có lọc bám khi cuộn. Tin tức có ba bài mẫu để thử mục lục và các khối liên quan. Danh mục con và ảnh banner nhóm quản lý ở `/admin/categories`.
- `/cart` gửi các dòng đã chọn vào `/checkout`. Tọa độ giao hàng tùy chọn nằm trên đơn, người xử lý đơn mở được ghim. Khối chuyển khoản vẫn theo quy trình shop chốt đơn và phí ship trước.
- `/admin/feedback` mở cho `ADMIN` và nhân viên có phần `CUSTOMERS`. Tin hỗ trợ hiện với người gửi và người xử lý. Câu hỏi, đánh giá lên trang món sau khi được duyệt. Gợi ý theo giỏ có hàng riêng trên chi tiết món.
- Flyway có thêm `V27__create_customer_feedback.sql` và `V28__add_order_delivery_point.sql`. Thử backend chạy trong cơ sở dữ liệu `HomeStoreTestDb`, tách khỏi dữ liệu xem thử.
- Kiểm tra bản local 2026-12-27: backend **415/415 PASS**, Next build và typecheck **PASS**, lint còn **8 lỗi và 3 cảnh báo đã có**. Edge headless đã thử mũi tên banner, trang 2 với 12 món và cột lọc bám, mục lục bài, giỏ hai ảnh và chỉ gửi một dòng sang checkout, ghim từ tọa độ giả lập, bộ lọc 390 px và đăng nhập 320 px. Chưa chuyển khoản thật hoặc thử định vị bằng điện thoại thật.

## 1. Milestone hiện tại

Dự án đang chuyển thành web bán hàng thật cho shop **Gia Dụng Trâm Ank**.
Thứ tự việc nằm ở [`KE_HOACH_PHAT_TRIEN.md`](KE_HOACH_PHAT_TRIEN.md). Giai đoạn 1 (sửa nền) đã xong;
giai đoạn 2 (trang khách kiểu "Làn đi chợ") xong trừ các trang chính sách chờ chủ shop; giai đoạn 3 đang làm: đã có đăng món, tải ảnh, danh sách hàng, đơn hàng, số liệu, danh mục, hãng, khách hàng, tài khoản người làm, nhật ký. Chưa có CI, chưa sẵn sàng production.

## 2. Kết quả validation — ĐO THẬT

> Mọi dòng dưới đây là kết quả chạy thật trong phiên audit này. Không suy đoán.

### 2.1 Backend

| Lệnh | Kết quả | Ghi chú |
|---|---|---|
| `.\mvnw.cmd -B -o test` | **411/411 PASS** (2026-12-27) | SQL Server Docker, database riêng `HomeStoreTestDb` |
| `infrastructure\bootstrap.ps1` | **PASS** trên máy trống và khi chạy lại | Tạo cả `HomeStoreDb` và `HomeStoreTestDb` |

### 2.2 Frontend

| Lệnh | Kết quả | Chi tiết |
|---|---|---|
| `npm run typecheck` | **PASS** | 2026-12-27 |
| `npm run build` | **PASS** | 2026-12-27 |
| `npm run lint` | **FAIL** | 8 errors, 3 warnings; đều có từ trước |
| `npm run format:check` | **NOT VERIFIED** | Chưa chạy |

Ngày 2026-12-24, thử bằng Edge thật ở 360, 390, 820 và 1440: đăng nhập, đăng món kèm 2 ảnh, tải lại trang giữa chừng, bấm Đăng ba lần, thêm loại,
đổi ảnh bìa, ẩn rồi hoàn lại, đăng xuất. Chưa thử trên điện thoại thật.

Trước đó, đã chạy thử bằng Edge thật ở 390×844 và 1440×900: giỏ hàng → đặt hàng → trang đơn → tra cứu bằng SĐT →
admin xác nhận, nhập phí ship, sửa sản phẩm, đổi giá, đổi tồn kho. Trang chủ, bảng danh mục, ô tìm kiếm thử thêm ở
360, 820 và 1100, trên cả bản dev và bản build: không tràn ngang, không chữ dưới 12px, không lỗi console.

### 2.3 Lỗi lint còn lại

9 lỗi cùng rule `react-hooks/set-state-in-effect` (gọi `setState` đồng bộ trong `useEffect`), 3 cảnh báo
biến không dùng. Chạy `npm run lint` để xem danh sách hiện tại.

### 2.4 Test backend

Toàn bộ là `@SpringBootTest` + MockMvc trên SQL Server thật; không có H2, Testcontainers hay Mockito.
`src/test/resources/config/application.yaml` trỏ test sang `HomeStoreTestDb`, nên dữ liệu của shop không ảnh hưởng
test và ngược lại. `OrderConcurrencyTests` dùng nhiều luồng thật nên không rollback được; nó tự xóa đúng các dòng nó tạo.

### 2.5 Test frontend

| Mục | Kết quả |
|---|---|
| File test trong `src/` | **0** |
| Test runner trong devDependencies | **KHÔNG** |
| Script `test` trong `package.json` | **KHÔNG** |

## 3. Đã xong (có bằng chứng code)

| # | Hạng mục | Bằng chứng | Test cover |
|---|---|---|---|
| 1 | Flyway foundation, 26 migration, tách credential | `db/migration/V1..V26`, `application.yaml:16-24` | — |
| 2 | Category phân cấp + chặn cycle | `CategoryService.validateNoCycle()` `:231-254` | `CategoryIntegrationTests` (16) |
| 3 | Brand + validate website URL | `BrandService.validateWebsiteUrl()` `:170-191` | `BrandIntegrationTests` (20) |
| 4 | Attribute + AttributeValue | `AttributeService` | `AttributeIntegrationTests` (24) |
| 5 | Product core + archive | `Product.archive()` `:89-95` | `ProductIntegrationTests` (17) |
| 6 | ProductAttribute assignment | `ProductAttributeService` | `ProductAttributeIntegrationTests` (44) |
| 7 | ProductVariant + pricing | `ProductVariantService.validatePricing()` `:184-201` | `ProductVariantIntegrationTests` (12) |
| 8 | ProductMedia + primary | `ProductMediaService.unsetExistingPrimaries()` `:135-141` | `ProductMediaIntegrationTests` (8) |
| 9 | Inventory đầy đủ CRUD + adjust | `InventoryService` | `InventoryIntegrationTests` (7) |
| 10 | Cart guest + merge user | `CartService.getOrCreateCartEntity()` `:67-94` | `CartIntegrationTests` (7) |
| 11 | Checkout trừ kho + tạo order | `OrderService.checkout()` `:60-132` | `OrderIntegrationTests` (3) |
| 12 | Session auth + CSRF | `SecurityConfig`, `AuthController` | `AuthIntegrationTests` (8) |
| 13 | Public storefront API | `ProductController`, `CategoryController`, `BrandController` | `PublicProductIntegrationTests` (4) |
| 14 | Admin API 9 nhóm | 9 `Admin*Controller` | — (chung các test trên) |
| 15 | Request correlation + problem+json | `RequestCorrelationFilter`, `GlobalExceptionHandler` | `FoundationTests` (6) |
| 16 | Frontend: 38 route build thành công | output `npm run build` | 0 |
| 17 | Frontend: typecheck sạch | `tsc --noEmit` exit 0 | 0 |
| 18 | Đăng, sửa, ẩn món và danh sách hàng cho chủ shop; tải ảnh | `catalog/goods/`, `catalog/media/application/ImageStorage.java`, `features/admin/goods/` | `GoodsIntegrationTests` (14) |
| 19 | Đơn hàng xếp theo việc cần làm, nhận đơn kèm phí ship, trả lại tiền | `OrderBoardRepository`, `OrderService.adminConfirmOrder()`, `features/admin/orders/components/{order-board,order-work,fee-form}.tsx` | `OrderIntegrationTests` (15) |
| 20 | Số liệu tiền hàng, tiền hoàn và doanh thu ròng theo kỳ; bán chạy; cần nhập thêm | `SalesService`, `SalesRepository`, `features/admin/sales/` | `SalesIntegrationTests` (8) |
| 21 | Banner hẹn ngày, ảnh riêng cho điện thoại, hiện trên trang chủ | `content/banner/`, `features/admin/banners/components/banner-*.tsx`, `features/banners/` | `BannerIntegrationTests` (7) |
| 22 | Tìm theo giá, sửa chữ gõ sai, món gần nhất, gợi ý theo món đã xem | `ShoppingQuery`, `ProductFinder`, `SpellingGuess`, `ProductSearchRepository.findNearest()`, `features/catalog/model/search-reading.ts` | `ShoppingQueryTests` (34), `ProductSearchIntegrationTests` (14) |
| 23 | Tin tức: hẹn ngày, tự tìm hashtag và món trong bài | `content/article/`, `features/admin/articles/`, `features/articles/`, `app/(storefront)/news/` | `ArticleReaderTests` (7), `ArticleIntegrationTests` (7) |
| 24 | 8 ảnh banner có sẵn | `public/anh-banner/`, `features/admin/banners/model/stock-pictures.ts` | — |
| 25 | Ảnh giữa bài, chuyên mục | `PictureText`, `ArticleTopic`, `features/admin/articles/components/body-editor.tsx` | `ArticleIntegrationTests` (9), `ArticleReaderTests` (8) |
| 26 | Thông tin shop, mã QR nhận tiền, công tắc đặt hàng | `shop/`, `features/admin/shop/`, `features/shop/`, `features/order/components/transfer-card.tsx` | `ShopSettingsIntegrationTests` (5), `OrderIntegrationTests` (17) |
| 27 | Đợt giảm giá, gợi ý hàng bán chậm, bài đăng Facebook | `catalog/promotion/`, `features/admin/promotions/`, `features/promotions/` | `PromotionIntegrationTests` (11), `ShoppingQueryTests` (42) |
| 28 | Phần cho Google và Facebook | `lib/seo.ts`, `app/{robots,sitemap}.ts`, `components/seo/json-ld.tsx`, `features/catalog/model/product-json-ld.ts` | — |
| 29 | Trang chi tiết món, thông số theo nhóm hàng, ảnh theo loại, lời cam kết | `catalog/goods/application/SpecService.java`, `features/product-detail/`, `features/admin/goods/components/{spec-fields,kind-photos,category-chips}.tsx` | `GoodsIntegrationTests` (19), `ShopSettingsIntegrationTests` |
| 30 | Mua ngay không qua giỏ | `OrderService.checkout()`, `CheckoutController`, `features/checkout/`, `features/cart/components/{buy-buttons,kind-picker}.tsx` | `OrderIntegrationTests` (19) |
| 31 | Trang chủ theo nhóm hàng, ảnh và banner danh mục, nút hỗ trợ | `components/home/`, `features/catalog/model/home-groups.ts`, `components/layout/support-button.tsx`, `features/admin/taxonomy/components/category-form.tsx` | `CategoryIntegrationTests` (19) |
| 32 | Trang chủ do máy chủ xếp: bật tắt và đổi thứ tự các phần, ghim nhóm, bán chạy theo ngưỡng, đếm lượt xem; banner lớn và banner đứng hai bên; menu danh mục hai cột | `content/home/`, `features/admin/home/`, `features/home/`, `components/home/{use-rail,best-sellers}`, `components/layout/category-menu.tsx` | `HomeIntegrationTests` (11), `BannerIntegrationTests` (7) |
| 33 | Ảnh WebP, trang tin kiểu tạp chí có tìm bài và đếm lượt đọc, form danh mục có ảnh, trang Hãng và Khách hàng cho điện thoại | `catalog/media/application/ImageStorage.java`, `content/article/application/NewsService.java`, `features/articles/`, `features/admin/{taxonomy,customers}/` | `NewsIntegrationTests` (7), `GoodsIntegrationTests` (21) |
| 34 | Tài khoản người làm, phân quyền theo phần, bắt đổi mật khẩu tạm, giới hạn đăng nhập sai, khóa có tác dụng ngay | `identity/application/StaffService.java`, `identity/security/{SecurityConfig,SignedInUser,ActiveAccountFilter,LoginLimiter}.java`, `features/admin/staff/`, `components/admin/admin-shell.tsx` | `StaffIntegrationTests` (52), `LoginLimiterTests` (3) |
| 35 | Nhật ký sửa giá, số lượng, hủy đơn, giảm giá; khách gộp theo số điện thoại | `shop/infrastructure/ShopChangeLog.java`, `order/infrastructure/BuyerRepository.java`, `features/admin/{changes,customers}/` | `ShopChangesAndBuyersTests` (7) |

## 4. Đang dở / chưa hoàn chỉnh

| # | Hạng mục | Trạng thái | Bằng chứng |
|---|---|---|---|
| 1 | `/admin` auth guard | **Chỉ client-side** | `admin-shell.tsx` ẩn nội dung khi không phải người của shop hoặc phần đó chưa được giao; dữ liệu do server chặn |
| 2 | `/admin/media` | **UI tĩnh, đã bỏ khỏi menu**; ảnh tải ngay ở trang đăng món | `app/admin/media/page.tsx:46,154` |
| 3 | `/admin/pricing` | **Bảng rỗng, đã bỏ khỏi menu** | `app/admin/pricing/page.tsx:27,37` |
| 4 | Forgot/reset password | **`setTimeout` giả** | `forgot-password/page.tsx:18`, `reset-password/page.tsx:32` |
| 5 | Admin payments | **localStorage, đã bỏ khỏi menu** | `admin-store-settings-form.tsx` không còn ai dùng |
| 5b | Banner bản cũ | **Không còn ai dùng** | `features/admin/banners/components/admin-banners-table.tsx`, `components/admin/content/banner-create-preview.tsx` |
| 6 | Wishlist/addresses | **localStorage** | `wishlist-context.tsx:26`, `customer-address-manager.tsx:38` |
| 7 | ~~`PUT /auth/profile`, `/auth/password`~~ | Đã mở | KI-02 |
| 8 | ~~Catalog fallback fixture~~ | **Đã bỏ**: API hỏng thì `/products` báo lỗi, rỗng thì báo chưa có món | `products/page.tsx` |
| 9 | `NEXT_PUBLIC_API_BASE_URL` | **Dead config + sai port** | `lib/config/index.ts:2` default `8080` vs thật `18080` |
| 11 | Component trang chủ, menu cũ | **Không còn ai dùng** | `components/home/{home-hero,category-discovery,featured-products,home-values,practical-product-discovery,editorial-feature,everyday-use-discovery}.tsx`, `layout/mobile-navigation.tsx`, `lib/config/{site-navigation,home-content}.ts`; từ 2026-12-24 thêm `features/catalog/components/{catalog-header,catalog-search,catalog-toolbar,product-card,product-media-placeholder}.tsx`, `features/catalog/{data/catalog-source,fixtures}`, `features/product-detail/components/{product-breadcrumb,product-detail-summary,related-products}.tsx`; phần quản trị cũ: `features/admin/products/`, `components/admin/products/`, `components/admin/commerce/order-flow.tsx`, `features/admin/orders/components/{admin-orders-table,admin-order-detail-container,admin-order-detail-view}.tsx` (`admin-order-api.ts` chỉ còn trang `/admin/payments` ngoài menu dùng) |
| 13 | Ảnh thừa | Ảnh đã tải mà không đăng, hoặc đã bỏ khỏi món, banner, **vẫn nằm trên đĩa** | `ImageStorage` chưa có việc dọn |
| 14 | `/admin/inventory`, `/admin/attributes` | Còn chạy nhưng **không có trong menu**: số lượng sửa ở trang món, thuộc tính chưa có chỗ gắn vào món | `admin-navigation.ts` |
| 12 | Nút Gọi shop, Nhắn Zalo, Messenger, nút hỗ trợ | **Ẩn** tới khi chủ shop điền số ở `/admin/shop` | `features/shop/data/public-shop.ts` |
| 10 | 5 lỗi lint `no-unused-vars` | **Chưa dọn** | Mục 2.3 |

## 5. Known issue (có ID + evidence)

| ID | Mức | Vấn đề | Evidence | Loại |
|---|---|---|---|---|
| ~~KI-01~~ | ĐÃ SỬA | Xem đơn chỉ bằng mã đơn. Nay cần đăng nhập đúng chủ đơn, hoặc `POST /orders/lookup` với mã đơn + SĐT | 2026-12-23, xem `AI_CHANGELOG.md` | — |
| ~~KI-02~~ | ĐÃ SỬA | `PUT /auth/profile`, `/auth/password` bị chặn. Nay `authenticated()` | 2026-12-23, xem `AI_CHANGELOG.md` | — |
| ~~KI-03~~ | ĐÃ SỬA | Mật khẩu admin trong source. Nay lấy từ `ADMIN_EMAIL`/`ADMIN_PASSWORD`, chỉ tạo lần đầu, không ghi đè | 2026-12-23, xem `AI_CHANGELOG.md` | — |
| **KI-04** | **TRUNG BÌNH** | Chưa có CI; test phải chạy tay và cần Docker | Mục 2.4 | PROCESS |
| ~~KI-05~~ | ĐÃ SỬA | Sai đường dẫn cập nhật biến thể | 2026-12-23, xem `AI_CHANGELOG.md` | — |
| ~~KI-06~~ | ĐÃ SỬA | Sai đường dẫn cập nhật tồn kho | 2026-12-23, xem `AI_CHANGELOG.md` | — |
| ~~KI-07~~ | ĐÃ SỬA | UI gửi `active` trong khi backend cần `status` | 2026-12-23, xem `AI_CHANGELOG.md` | — |
| ~~KI-08~~ | ĐÃ SỬA | Hủy đơn hoàn kho 2 lần. Nay `OrderStatus.canTransitionTo()` chặn | 2026-12-23, xem `AI_CHANGELOG.md` | — |
| **KI-09** | **TRUNG BÌNH** | `PublicProductAttributeQueryService` nuốt exception, trả list rỗng | `:58-60,105-107` | BUG |
| ~~KI-10~~ | ĐÃ SỬA | `listActiveProducts` tải toàn bảng variant. Nay chỉ đọc variant của trang đang xem | 2026-12-24, xem `AI_CHANGELOG.md` | — |
| **KI-11** | **TRUNG BÌNH** | `orders.*` enum không có CHECK constraint | `V13:14-16` | DATA |
| **KI-12** | **TRUNG BÌNH** | `CategoryService.isAncestryActive` gọi `findAll()` mỗi request | `:208-211` | PERF |
| **KI-13** | **TRUNG BÌNH** | Cookie không có `Secure`/`SameSite` | `CartController.java:116-120` | SECURITY |
| ~~KI-14~~ | ĐÃ SỬA | Email cá nhân tự lên `ADMIN`. Nay không còn | 2026-12-23, xem `AI_CHANGELOG.md` | — |
| **KI-15** | **TRUNG BÌNH** | Lint fail 8 errors | Mục 2.3 | QUALITY |
| **KI-16** | **TRUNG BÌNH** | Admin bị chặn sai status: gán thuộc tính trả 409, variant/media trả 400 | `ProductService.java:149` vs `ProductVariantService.java:178` | CONSISTENCY |
| **KI-17** | **THẤP** | `product_media.is_primary` không có unique partial index | `V11:8` | DATA |
| **KI-18** | **THẤP** | `carts.user_id` không unique ⇒ `findByUserId` có thể throw | `V12:15`, `CartRepository.java:10` | DATA |
| **KI-19** | **THẤP** | `inventory_items.sku` stale khi đổi SKU variant | `InventoryService.java:92` | DATA |
| **KI-20** | **THẤP** | `getAvailableQuantity` không xét `allowBackorder` | `InventoryItem.java:59-61` vs `:63-72` | CONSISTENCY |
| **KI-21** | **THẤP** | 5 timestamp dùng `now()` (giờ máy) thay vì `now(UTC)` | `Product.java:72`, `Order.java:132`, `Cart.java:42`… | DATA |
| **KI-22** | **THẤP** | `reserve()`/`release()` không có caller | Grep: chỉ tự tham chiếu | DEAD |
| ~~KI-23~~ | ĐÃ SỬA | Trang đơn hàng ngoài `(storefront)`. Nay đã nằm trong | 2026-12-23, xem `AI_CHANGELOG.md` | — |
| **KI-24** | **THẤP** | Token drift: `/dev/design-system` ghi hex khác `tokens.css` | `dev/design-system/page.tsx:35` vs `tokens.css:2` | DOC |
| **KI-25** | **THẤP** | `SlugNormalizer.java:20` có 2 `replace()` giống hệt nhau | `:20` | DEAD |
| **KI-26** | **THẤP** | `/dev/design-system` public, không guard | `dev/design-system/page.tsx:13` | SECURITY |
| **KI-27** | **TRUNG BÌNH** | Không giới hạn số lần gọi `/auth/register`, `/orders/lookup`, `/checkout`. Đăng nhập đã có giới hạn (2026-12-26) | `SecurityConfig` | SECURITY |
| **KI-30** | **THẤP** | `POST /admin/images` gửi sai kiểu (không phải multipart) trả 500 thay vì 4xx | `GlobalExceptionHandler` chưa có nhánh riêng | BUG |
| **KI-28** | **THẤP** | Hủy đơn của hàng cho đặt trước (`allowBackorder`) có thể cộng dư tồn kho | `InventoryItem.deduct()` chặn ở 0 nhưng hủy đơn cộng lại đủ số đặt | BUG |
| ~~KI-29~~ | ĐÃ SỬA | Tài khoản ngân hàng chỉ lưu `localStorage`. Nay ở `/admin/shop`, lưu trong database | 2026-12-24, xem `AI_CHANGELOG.md` | — |

Chi tiết security: [`AI_SECURITY.md`](AI_SECURITY.md) mục 5.

## 6. Technical debt

### 6.1 OBSERVED — xác nhận được bằng đọc code

| # | Vấn đề | Evidence |
|---|---|---|
| TD-1 | `cart/application/CartService` import 6 repo của 4 feature khác | `CartService.java:41-47` |
| TD-2 | `order/application/OrderService` import DTO của `cart` và `inventory` | `OrderService.java:11-12,16` |
| TD-3 | 3 controller đọc `UserAccountRepository` trực tiếp (logic trùng lặp) | `CartController.java:124`, `CheckoutController.java:61`, `OrderController.java:42` |
| TD-4 | `AdminCustomerService` N+1 query | `:36` trong `.stream().map()` |
| TD-5 | `PublicProductAttributeQueryService` đặt ở `infrastructure` nhưng trả DTO của `api` | `:6-8` import `catalog.product.api.*` |
| TD-6 | 2 phong cách timestamp (UTC vs local) cùng tồn tại | KI-21 |
| TD-7 | `cart.api.CartController` hằng số bị `order.api.CheckoutController` import | `CheckoutController.java:14` |
| TD-8 | `ProductService.getActiveProductOrThrow()` tên sai, không chặn `INACTIVE` | `:145-152` |
| TD-9 | `Product`/`ProductVariant`/`Order`/`Cart`/`CartItem`/`InventoryItem`/`ProductMedia`/`OrderItem` dùng **set timestamp trong constructor** thay vì `@PrePersist` | 8 entity |
| TD-10 | `ProductAttribute`/`ProductAttributeValue` import 4 annotation Spring Data Auditing **không dùng** | `ProductAttribute.java:4-6` |
| TD-11 | 3 bản `run-api.ps1` trùng nội dung | root, `homestore-api/`, `homestore-web/` |
| TD-12 | 4 dead export frontend | `admin-module-placeholder.tsx:12`, `settings-preview.tsx:60`, `product-editor.tsx:197`, `auth-preview-form.tsx:11` |
| TD-13 | `src/hooks/` và `src/types/` **rỗng** | — |
| TD-14 | `lib/config/index.ts` dead + sai port | `:2` |

### 6.2 SUSPECTED — nghi ngờ, chưa verify

| # | Nghi ngờ | Cần gì để verify |
|---|---|---|
| ~~SD-1~~ | Đã xác nhận là lỗi thật và đã sửa (bán lố món cuối) | `OrderConcurrencyTests` |
| SD-2 | `IncorrectResultSizeDataAccessException` khi user có 2 cart | Test tạo 2 cart cùng `user_id` |
| SD-3 | Thêm variant trùng SKU trong request song song ⇒ cả 2 pass `existsBySku` | Concurrent POST test |
| SD-4 | Thiếu index `(status, created_at)` trên `products` làm storefront chậm khi dữ liệu lớn | Benchmark với >10k sản phẩm |
| SD-5 | `products` không có index bắt đầu bằng `status` ⇒ sort file | `EXPLAIN` plan thật |
| SD-6 | `OrderService.checkout` trừ kho trước, tạo order sau — nếu insert order lỗi thì rollback đúng, nhưng nếu `attributes_json` lỗi thì order vẫn tạo với `null` | Test với attribute không serialize được |
| SD-7 | `product_media.url` không validate scheme ⇒ nếu render sai chỗ thì XSS | Kiểm tra cách render trong frontend |

## 7. Việc tiếp theo

Xem [`KE_HOACH_PHAT_TRIEN.md`](KE_HOACH_PHAT_TRIEN.md).

## 8. Câu hỏi mở — cần maintainer trả lời

| # | Câu hỏi | Tại sao quan trọng |
|---|---|---|
| ~~Q1~~ | Đã quyết: giữ, đọc từ biến môi trường, chỉ tạo lần đầu | — |
| Q2 | Giá trị `VNPAY`/`MOMO` trong `PaymentMethod` có dùng trong tương lai không? Nếu không, có nên bỏ? | Ảnh hưởng schema migration |
| ~~Q3~~ | Đã quyết: giỏ và đơn luôn dùng giá hiện tại; giá đổi thì khách phải xem lại | — |
| Q4 | Frontend dùng taxonomy tĩnh hay API category? Hiện cả hai cùng tồn tại. | Ảnh hưởng toàn bộ storefront |
| Q5 | `totalSpent` của khách hàng tính theo "đã đặt" hay "đã thanh toán"? | Ảnh hưởng `AdminCustomerService` |
| Q6 | Có kế hoạch bán multi-vendor không? Cần thêm cột `tenant_id`/`branch_id` sớm không? | Ảnh hưởng 23 bảng |
| Q7 | Có giữ `documents` cũ trong `docs/*.md` không, hay gộp/xoá? | Nhiều file đã lỗi thời (mục 9) |
| Q8 | Có deploy production không? Nếu có, hạ tầng ở đâu? | `DEPLOYMENT.md` chưa xác minh được |

## 9. Tài liệu cũ đã lỗi thời

Các file sau **mâu thuẫn với code**. Theo `PROMPT_TEMPLATE_AI_DOCS.md` mục 0.3, **code thắng** — sửa claim sai trong docs, không sửa code theo docs sai.

| File | Claim sai | Thực tế | Evidence |
|---|---|---|---|
| `HOW_TO_RUN.md:99-109` | 11 route storefront "được cam kết hoạt động" | Có route nhưng `/account/wishlist`, `/account/addresses` chỉ localStorage | `wishlist-context.tsx:26` |
| `HOW_TO_RUN.md:123-136` | 14 route admin hoạt động | `/admin/media`, `/admin/pricing` là stub | `admin/media/page.tsx:46` |
| `infrastructure/README.md` | Không nhắc `bootstrap.ps1` | Có `bootstrap.ps1` + `BOOTSTRAP.md` | `infrastructure/` |
| `docs/backend-architecture.md:41-43` | "Authentication implementation is **deferred**", "No JWT implementation", roles `CUSTOMER/STAFF/ADMIN` | Session auth **đã** implement; **không có** `STAFF` | `SecurityConfig.java`, `UserRole.java:3-6` |
| `docs/backend-architecture.md:65` | "CorsConfigurationSource implementation is deferred until a frontend requires cross-origin" | Grep `Cors` → **0 kết quả**; giải quyết bằng Next rewrite | `next.config.ts:8-15` |
| `docs/backend-architecture.md:71` | "Intended environments: local, test, production" | Chỉ **1** `application.yaml`, không profile | `src/main/resources/` |
| `docs/catalog-attributes.md:11` | "Attributes **not** associated with Products" | `ProductAttribute` **đã** tồn tại | `catalog/productattribute/` |
| `docs/catalog-attributes.md:26` | "AttributeValues can be **freely deleted**" | Bị chặn nếu đã gán cho product | `AttributeService.java:185-187` |
| `docs/catalog-product-core.md:13` | "ProductAttribute assignment and Media management **are deferred**" | Cả hai **đã** implement | `ProductAttributeService`, `ProductMediaService` |
| `docs/catalog-product-core.md:35` | "only Admin APIs are exposed… **no public storefront Product API**" | `ProductController` `/api/v1/products` **đã** có | `ProductController.java:11` |
| `docs/catalog-category.md:39` | "authorization roles will be enforced **in the security milestone**" | `hasRole("ADMIN")` **đã** có | `SecurityConfig.java:125` |
| `docs/frontend-foundation.md:39-40` | "HOME-FE-0 scope… **No business logic, commerce UI** implemented" | 38 route, 160 file TS/TSX, đã nối API | output `npm run build` |
| `docs/frontend-foundation.md:43-48` | Milestone FE-2..FE-5 liệt kê là tương lai | FE-1..FE-7 **đã** xong (theo git log) | `git log` 30 commit gần nhất |
| `docs/frontend-design-system.md:29-30` | "UI Font: **Geist**" | `Be_Vietnam_Pro` + `Lora` | `app/layout.tsx:2,7,14` |
| `docs/frontend-design-system.md:15-23` | Hex token `#F7F6F2`, `#23533C`… | `#f8faf7`, `#2f6b49`… | `src/styles/tokens.css:2-16` |
| `docs/frontend-catalog.md:22-25` | `CatalogItem` "Price, stock… **intentionally absent**" | Đã có `fetchPublicProducts` với giá | `catalog-api.ts:14` |
| `docs/frontend-global-layout.md:29` | "Search, Account, Cart remain **future destinations**" | `/cart`, `/login`, `/account/*` **đã** nối API | `features/cart/data/cart-api.ts` |
| `docs/frontend-product-detail.md:29-33` | PDP "contains no price, inventory, SKU, variant… cart action" | Có giá, tồn kho, add-to-cart | `product-detail/components/` |
| `homestore-web/README.md:19,21` | Nói `app/page.tsx`, font Geist | `src/app/page.tsx`, Be Vietnam Pro | `app/layout.tsx` |
| `homestore-api/HELP.md:12` | "Spring Boot **4.1.0**" | Đúng | `pom.xml:8` — **HELP.md chính xác**, HOW_TO_RUN sai |

## 10. Working tree hiện tại

Chạy `git status`; không chép danh sách vào đây vì sẽ cũ ngay.

## 11. Môi trường audit

| Thành phần | Phiên bản |
|---|---|
| OS | Windows |
| Java | OpenJDK **17.0.19** (Temurin) |
| Node.js | **v24.18.0** |
| npm | **11.16.0** |
| Docker CLI | **29.6.2** |
| Docker daemon | 29.8.1, chạy được (2026-12-23) |
| Maven | qua `mvnw.cmd` (wrapper) — `.mvn/wrapper/maven-wrapper.properties` |

Version dependency xác nhận từ m2 repo cache:

| Dependency | Version |
|---|---|
| `spring-boot-starter-parent` | 4.1.0 |
| `spring-security-core` | 7.1.0 |
| `flyway-core` | 12.4.0 |
| `mssql-jdbc` | 13.4.0.jre11 |
