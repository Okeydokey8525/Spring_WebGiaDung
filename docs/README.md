# HomeStore — Tài liệu

> **Entry point cho người đọc.** Trang này chỉ là bảng điều hướng, không phải tài liệu kỹ thuật.
> Nếu bạn là **AI coding agent** → đọc [`../AGENTS.md`](../AGENTS.md) trước.

## 3 điều cần biết ngay

**1. Đây là web bán đồ gia dụng, một cửa hàng duy nhất.**
Không phải marketplace: không seller, không hoa hồng, không đánh giá, không voucher
([`DOMAIN.md`](DOMAIN.md) mục 1).

**2. Backend và frontend là 2 tiến trình riêng biệt, nối qua HTTP.**
Backend Spring Boot ở cổng `18080`, frontend Next.js ở cổng `3000`.
Frontend gọi backend **qua Next.js rewrite** nên request luôn cùng origin — vì vậy **không**
cần cấu hình CORS ở backend ([`ARCHITECTURE.md`](ARCHITECTURE.md) mục 3).

**3. Muốn chạy được thì cần SQL Server.**
Toàn bộ test backend và mọi tính năng đều cần database thật. Không có H2, không có
Testcontainers, không có dữ liệu mẫu tự động ([`DEVELOPMENT.md`](DEVELOPMENT.md) mục 3).

## Đọc gì trước

| Bạn muốn | Đọc theo thứ tự này |
|---|---|
| **Làm quen codebase trong 30 phút** | [`ONBOARDING.md`](ONBOARDING.md) |
| **Chạy được dự án** | [`DEVELOPMENT.md`](DEVELOPMENT.md) |
| **Hiểu hệ thống hoạt động thế nào** | [`ARCHITECTURE.md`](ARCHITECTURE.md) |
| **Hiểu nghiệp vụ** | [`DOMAIN.md`](DOMAIN.md) |
| **Sửa một chức năng cụ thể** | [`ONBOARDING.md`](ONBOARDING.md) mục 3 — bảng "sửa X thì mở file nào" |
| **Đọc/thiết kế database** | [`DATABASE.md`](DATABASE.md) |
| **Thêm endpoint / sửa phân quyền** | [`SECURITY.md`](SECURITY.md) |
| **Triển khai lên máy chủ** | [`DEPLOYMENT.md`](DEPLOYMENT.md) |

## Hai bộ tài liệu này khác nhau thế nào

| | Bộ cho người (file trong thư mục này) | Bộ cho AI (`docs/AI_*.md`) |
|---|---|---|
| **Trả lời** | "Tại sao nó hoạt động thế này?" | "Chính xác bao nhiêu, ở file nào?" |
| **Có sơ đồ** | Có (Mermaid) | Có, nhưng thiên về dependency |
| **Có ví dụ từng bước** | Có | Không — chỉ quy tắc |
| **Trích dẫn** | File quan trọng | `file:line` cụ thể |
| **Dành cho** | Người đọc, trao đổi với team | AI agent tiếp quản project |

Hai bộ **không trùng nội dung**. File người đọc trỏ tới file AI tương ứng khi cần độ chính xác.

## Danh mục

### Dành cho người

| File | Nội dung |
|---|---|
| [`ONBOARDING.md`](ONBOARDING.md) | Cấu trúc thư mục · bảng "sửa X thì mở file nào" · lệnh tra cứu nhanh · chỗ dễ sửa sai |
| [`DEVELOPMENT.md`](DEVELOPMENT.md) | Yêu cầu môi trường · cài đặt · bảng profile · lệnh build/test · **kết quả test đã đo thật** · troubleshooting |
| [`ARCHITECTURE.md`](ARCHITECTURE.md) | Tổng quan · sơ đồ Mermaid · **sequence diagram** luồng chính · kiến trúc frontend · convention |
| [`DOMAIN.md`](DOMAIN.md) | Nghiệp vụ · **state diagram** mọi vòng đời · giải thích tại sao có quy tắc này · các ngoại lệ |
| [`DATABASE.md`](DATABASE.md) | Bảng theo **nhóm nghiệp vụ** · quyết định thiết kế · **quy trình thêm migration an toàn** · truy vấn mẫu |
| [`SECURITY.md`](SECURITY.md) | Mô hình bảo mật · **checklist thêm endpoint mới** · CSRF · upload · **danh sách nợ bảo mật** |
| [`DEPLOYMENT.md`](DEPLOYMENT.md) | Hiện trạng hạ tầng (có thật không) · checklist production · **mục "Điều chưa xác minh"** |

### Dành cho AI agent

| File | Nội dung |
|---|---|
| [`../AGENTS.md`](../AGENTS.md) | **Entry point.** Source-of-truth hierarchy · luật cấm · workflow · bản đồ tài liệu |
| [`AI_PROJECT_CONTEXT.md`](AI_PROJECT_CONTEXT.md) | Mục đích · phạm vi · actor · module · luồng dữ liệu · domain model |
| [`AI_RULES.md`](AI_RULES.md) | Luật coding · architecture · money · enum/state · security · test · **17 NEVER** |
| [`AI_ARCHITECTURE.md`](AI_ARCHITECTURE.md) | Tầng · dependency direction · service boundary · security architecture · frontend |
| [`AI_SECURITY.md`](AI_SECURITY.md) | Ma trận authorization · CSRF · IDOR · **13 nợ bảo mật có ID** |
| [`AI_DATABASE.md`](AI_DATABASE.md) | 15 bảng · 21 FK · 25 index · convention · **thay đổi schema bị cấm** |
| [`AI_DOMAIN_RULES.md`](AI_DOMAIN_RULES.md) | Business rule · vòng đời 9 thực thể · giá · tồn kho |
| [`AI_CURRENT_STATE.md`](AI_CURRENT_STATE.md) | Trạng thái thật · **26 known issue có evidence** · **kết quả validate đo thật** |
| [`AI_WORKFLOW.md`](AI_WORKFLOW.md) | Quy trình trước / trong / sau khi sửa code |
| [`AI_CHANGELOG.md`](AI_CHANGELOG.md) | Lịch sử thay đổi · **17 quyết định đang hiệu lực — đừng lật ngược** |

### Quy trình (không mô tả hệ thống)

| File | Nội dung |
|---|---|
| [`AI_WORK_OPTIMIZATION_RULE.md`](AI_WORK_OPTIMIZATION_RULE.md) | Quy tắc tối ưu context/tool call khi làm việc |
| [`nguyen-tac-lam-viec-dai.md`](nguyen-tac-lam-viec-dai.md) | 12 nguyên tắc làm việc (rà soát, không bịa, hỏi khi chưa rõ…) |
| [`PROMPT_TEMPLATE_AI_DOCS.md`](PROMPT_TEMPLATE_AI_DOCS.md) | Template dùng để audit + viết lại tài liệu. **Xoá sau khi dùng xong.** |

## Trạng thái hiện tại — nói thẳng

Dự án **đang phát triển**, chưa sẵn sàng production. Ba điều nên biết trước khi đầu tư thời gian:

| Vấn đề | Mức độ |
|---|---|
| **Không có CI/CD.** 190 test backend phải chạy tay, cần SQL Server. Lint đang **fail 10 lỗi**. | Cao |
| **Banner, phí ship, tài khoản ngân hàng trong trang quản trị chỉ lưu trên trình duyệt**, khách không thấy. | Cao |
| **Chưa giới hạn số lần đăng nhập, tra cứu đơn, đặt hàng.** | Trung bình |

Kế hoạch làm tiếp: [`KE_HOACH_PHAT_TRIEN.md`](KE_HOACH_PHAT_TRIEN.md) · Thương hiệu, nội dung: [`THUONG_HIEU_VA_NOI_DUNG.md`](THUONG_HIEU_VA_NOI_DUNG.md) · Pháp lý: [`PHAP_LY_VAN_HANH.md`](PHAP_LY_VAN_HANH.md)

Danh sách đầy đủ vấn đề: [`AI_CURRENT_STATE.md`](AI_CURRENT_STATE.md) mục 5.

## Cập nhật tài liệu

| Khi sửa gì | Cập nhật file nào |
|---|---|
| Business rule | `DOMAIN.md` + `AI_DOMAIN_RULES.md` |
| Thêm/sửa endpoint | `SECURITY.md` + `AI_SECURITY.md` |
| Đổi schema | `DATABASE.md` + `AI_DATABASE.md` |
| Đổi kiến trúc | `ARCHITECTURE.md` + `AI_ARCHITECTURE.md` |
| Hoàn thành / hỏng tính năng | `AI_CURRENT_STATE.md` |
| Quyết định kiến trúc mới | `AI_CHANGELOG.md` |

Chi tiết: [`AI_WORKFLOW.md`](AI_WORKFLOW.md).
