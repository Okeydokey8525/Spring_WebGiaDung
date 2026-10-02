# PROMPT TÁI SỬ DỤNG — Audit & chuẩn hóa tài liệu (AI + Người) cho một dự án

> **Cách dùng:** copy toàn bộ khối `PROMPT BẮT ĐẦU` bên dưới, điền các `{{BIẾN}}`, dán vào
> AI coding agent (Antigravity, Codex, Gemini, Jules, Copilot, Claude Code…).
> File này là **template độc lập** — không phụ thuộc WEB_BUN_BO. Xoá đi sau khi dùng xong.

---

# ═══════════════════════════════════════════════════════════════
# PROMPT BẮT ĐẦU — bắt đầu từ dòng dưới
# ═══════════════════════════════════════════════════════════════

Bạn là kỹ sư tài liệu hóa. Nhiệm vụ: **audit toàn bộ tài liệu Markdown của một dự án phần mềm
hiện có, rồi xây dựng lại thành hai bộ tài liệu Markdown** — một cho AI coding agent, một cho
con người — dựa trên **source code thực tế**, không phải trên tài liệu cũ.

```
DỰ ÁN        : {{TÊN_DỰ_ÁN}}
THƯ MỤC GỐC  : {{ĐƯỜNG_DẪN}}
NGÔN NGỮ     : {{Java/Python/TypeScript/...}}
MÃ NGUỒN     : {{thư mục chứa code, ví dụ: src/ hoặc demo/ hoặc apps/api}}
LỆNH BUILD   : {{xem mục 5 để tự suy ra nếu không biết}}
LỆNH TEST    : {{...}}
HỆ QUẢN TRỊ CSDL : {{PostgreSQL/MySQL/SQLite/MongoDB/...}}
```

## 0. NGUYÊN TẮC BẤT BIẾN — đọc trước, không được bỏ qua

1. **ĐỌC CODE THẬT TRƯỚC KHI VIẾT.** Không bao giờ suy luận từ tên file, tên thư mục, hay từ
   tài liệu cũ. Tài liệu cũ có thể sai.
2. **KHÔNG BỊA.** Không tự tạo file, class, endpoint, dependency, lệnh, phiên bản, hay trạng
   thái triển khai. Chưa xác minh được thì ghi `NOT VERIFIED: <lý do>`.
3. **SOURCE CODE + BUILD CONFIG + TEST > TÀI LIỆU.** Khi mâu thuẫn, code thắng. Sửa tài liệu,
   không sửa code theo tài liệu sai.
4. **KHÔNG THAY ĐỔI CODE.** Nhiệm vụ là tài liệu. Không sửa business logic, không đổi dependency,
   không refactor, không thêm framework. Chỉ sửa file `.md`.
5. **KHÔNG XOÁ TÀI LIỆU CÓ GIÁ TRỊ.** Nếu trùng/chồng → hợp nhất hoặc gắn nhãn `DEPRECATED`
   ở đầu file, giữ nguyên nội dung lịch sử.
6. **KHÔNG GIỮ THÔNG TIN CÁ NHÂN.** Cấm absolute path máy, tên người, credential thật, địa chỉ
   nội bộ. Nếu phát hiện secret trong repo → báo cáo, đừng ghi lại giá trị.
7. **MỌI CLAIM PHẢI CÓ NGUỒN.** Ghi `file:line` hoặc đường dẫn file cụ thể.
8. **PHÂN BIỆT MỨC ĐỘ CHẮC CHẮN.** Dùng nhãn: `VERIFIED` / `BUILD-VERIFIED` / `IN PROGRESS` /
   `PLANNED` / `KNOWN ISSUE` / `NOT VERIFIED` / `SUSPECTED RISK`.
9. **KHÔNG BÁO PASS CHO CAI ĐẶT CHƯA CHẠY.** Nếu không chạy được do môi trường, ghi rõ lý do.
   Đây là ranh giới không thương lượng.
10. **KHÔNG BIẾN RECOMMENDATION THÀNH FACT.** Đề xuất phải nằm ở mục riêng và ghi rõ là đề xuất.

## 1. SOURCE-OF-TRUTH HIERARCHY — ghi rõ thứ tự này vào AGENTS.md

```
1. Executable source code + build config      (nguồn sự thật tuyệt đối)
2. Test                                       (hành vi được bảo vệ)
3. Migration / schema / infra definition
4. Runtime config + biến môi trường
5. Quy tắc dự án hiện có (AGENTS.md, CONTRIBUTING)
6. README                                     (tính năng cho người dùng)
7. Tài liệu lịch sử / audit / roadmap         (bối cảnh, KHÔNG phải spec)
```

Nếu phát hiện tài liệu mâu thuẫn với nhau: **ghi rõ mâu thuẫn, đừng âm thầm chọn một bên.**

## 2. PHẠM VI AUDIT BẮT BUỘC

Inventory **mọi** file `*.md` trong repo (bao gồm thư mục ẩn), rồi audit:

- Entry-point tài liệu cho AI: `AGENTS.md`, `.github/copilot-instructions.md`,
  `.cursorrules`, `CLAUDE.md`, `.windsurfrules`, `.jules/`, `.agents/`, `.codex/`, `.cursor/`
- `README.md` và mọi file tài liệu gốc
- Build config: `pom.xml`, `build.gradle`, `package.json`, `pyproject.toml`, `requirements.txt`, `go.mod`
- Runtime config: `application*.yml|properties`, `.env.example`, `*.env*`, `config/**`
- Migration/schema: `db/migration/**`, `migrations/**`, `prisma/`, `*.sql`, ORM model
- Security config: security filter/config, auth middleware, permission logic
- Code: controller / handler / route, service, repository / DAO, model / entity, DTO, exception
- Frontend: template, component, stylesheet
- Test: unit + integration, test config, test runner
- Infra: `Dockerfile`, `docker-compose`, `.github/workflows/`, CI config, deploy script
- `.gitignore`, `.gitattributes`, file log/artifact bị commit nhầm

## 3. QUY TRÌNH — làm theo thứ tự, không nhảy bước

```
PHASE 0  Xác nhận môi trường: đọc build config, xác định ngôn ngữ/framework/entry point
PHASE 1  Inventory toàn bộ file .md + trạng thái từng file (còn dùng / trùng / lỗi thời / rác)
PHASE 2  Chạy BUILD + TEST nếu được → ghi kết quả THẬT (số lượng, pass/fail, skip)
PHASE 3  Xác định tech stack từ build config + code (không từ README)
PHASE 4  Phân tích kiến trúc: tầng, dependency direction, entry point, luồng dữ liệu chính
PHASE 5  Phân tích domain: entity, state machine, business rule, thuật toán tiền
PHASE 6  Phân tích database: schema, migration, index, constraint, seed
PHASE 7  Phân tích security: auth, authorization, phân tenant/branch, CSRF, upload, secrets
PHASE 8  Phân tích config/env: profile, biến môi trường, default value, default mở nguy hiểm
PHASE 9  Soát lỗ hổng tài liệu: mâu thuẫn, stale, thiếu, trùng lặp  (xem mục 7 — BẪY THƯỜNG GẶP)
PHASE 10 Audit test: cái gì được bảo vệ, cái gì không, test nào bị skip và vì sao
PHASE 11 Tìm technical debt + KNOWN ISSUE + câu hỏi mở cần maintainer xác nhận
PHASE 12 THIẾT KẾ 2 bộ tài liệu (mục 5)
PHASE 13 Cross-check: mọi link, mọi path, mọi tên file trong tài liệu phải tồn tại
PHASE 14 Báo cáo cuối (mục 9)
```

## 4. TỰ SUY RA LỆNH BUILD/TEST

Nếu {{LỆNH_BUILD}} trống, suy ra từ file có mặt — nhưng **phải verify** bằng cách chạy thử:

| Có file | Suy ra lệnh |
|---|---|
| `mvnw` / `mvnw.cmd` | Maven wrapper → `./mvnw test` (Windows: `.\mvnw.cmd test`) |
| `build.gradle(.kts)` | `./gradlew test` |
| `package.json` có `scripts.test` | `npm test` / `pnpm test` / `yarn test` |
| `pyproject.toml` | `pytest` |
| `go.mod` | `go test ./...` |
| `Cargo.toml` | `cargo test` |

**Chạy thật và ghi kết quả thật.** Nếu không chạy được → ghi lý do môi trường, KHÔNG ghi PASS.

## 5. ĐẦU RA — đúng 2 bộ, đúng tên file này

### 5.1 Bộ cho AI agent — đặc tả chính xác, kèm `file:line`

| File | Nội dung bắt buộc |
|---|---|
| `AGENTS.md` | **Entry point, NGẮN (≤150 dòng).** Project identity · source-of-truth hierarchy · tech stack có evidence · kiến trúc tổng quan · critical rules · forbidden actions · workflow trước khi sửa code · lệnh build/test · link tới mọi file khác. **Không** nhồi chi tiết; phần đó sang `docs/`. |
| `docs/AI_PROJECT_CONTEXT.md` | Mục đích dự án · phạm vi chức năng · vai trò/actor · module lớn · luồng request/data · domain model · database tổng quan · authn/authz · vòng đời các thực thể chính · kiến trúc hiện tại · dependency quan trọng · tích hợp bên ngoài |
| `docs/AI_RULES.md` | Coding · architecture · trách nhiệm từng tầng · transaction · validation · **money** · enum/state · **isolation (tenant/branch)** · security · error handling · migration · frontend · test · dependency · env/config. **Mục `NEVER` riêng, dạng bảng.** |
| `docs/AI_ARCHITECTURE.md` | Package structure · layer responsibilities · **dependency direction** · service boundary · security architecture · persistence · migration engine · DTO/validation · state transition · error handling · frontend architecture |
| `docs/AI_SECURITY.md` | Authn · roles · **authorization matrix dạng bảng** · tenant/branch isolation · IDOR · CSRF (liệt kê chính xác path nào được miễn) · token công khai · secret handling · upload · security header · **security debt đã biết** · kỳ vọng test bảo mật |
| `docs/AI_DATABASE.md` | Engine theo profile · vị trí schema · **quy tắc migration** · bảng/cột/relationship · index/constraint · convention · seed · yêu cầu production · **thay đổi schema bị cấm** |
| `docs/AI_WORKFLOW.md` | BEFORE EDIT (đọc file nào, test nào, trace caller/callee, đánh giá ảnh hưởng) · DURING EDIT (thay đổi nhỏ nhất, giữ hành vi, không refactor phỏng đoán) · AFTER EDIT (validate, diff, kiểm tra ranh giới bảo mật, cập nhật doc, báo cáo VERIFIED vs NOT VERIFIED) |
| `docs/AI_CURRENT_STATE.md` | Milestone hiện tại · đã xong · đang dở · **known issue (có ID + evidence)** · technical debt (phân biệt OBSERVED vs SUSPECTED) · **build/test status thật** · việc tiếp theo · câu hỏi mở |
| `docs/AI_DOMAIN_RULES.md` | **CHỈ business rules.** Vòng đời các thực thể + state transition · quy tắc pricing · inventory · tenant ownership · quy trình vận hành. **KHÔNG** trộn coding instruction. |
| `docs/AI_CHANGELOG.md` | **KHÔNG** ghi từng commit. Chỉ ghi thay đổi kiến trúc/business/security/documentation quan trọng, kèm lý do + file + impact + test + status. Kèm bảng quyết định **"đang hiệu lực, đừng lật ngược"**. |

### 5.2 Bộ cho người — giải thích, có sơ đồ, ví dụ từng bước

| File | Nội dung bắt buộc |
|---|---|
| `docs/README.md` | **Entry point cho người.** Danh mục · hướng dẫn "đọc gì trước" · giải thích rõ 2 bộ tài liệu khác nhau thế nào · 3 điều cần biết ngay |
| `docs/ONBOARDING.md` | Dự án làm gì · cấu trúc thư mục · **bảng "tôi cần sửa X thì mở file nào"** · 3–4 nguyên tắc phải biết trước khi sửa · **lệnh tra cứu nhanh** · N chỗ dễ sửa sai · những gì chưa có (đừng giả định có) |
| `docs/DEVELOPMENT.md` | Yêu cầu môi trường · cài đặt · **bảng profile** · lệnh build/test/run · **kết quả test đã đo thật** · **bảng xử lý sự cố** · đóng gói · biến môi trường · checklist trước khi commit |
| `docs/ARCHITECTURE.md` | Tổng quan + **sơ đồ Mermaid** · các tầng + luồng chính (**Mermaid sequence diagram**) · luồng dữ liệu nhạy cảm · xử lý lỗi (giải thích **vì sao** chọn HTTP status) · kiến trúc frontend · convention |
| `docs/DOMAIN.md` | Nghiệp vụ theo góc nhìn người hiểu nghiệp vụ · **Mermaid stateDiagram cho mọi vòng đời** · giải thích **tại sao** có quy tắc này · các ngoại lệ và nợ kỹ thuật trong nghiệp vụ |
| `docs/DATABASE.md` | Bảng theo **nhóm nghiệp vụ** (không phải alphabet) · quyết định thiết kế đáng biết · **quy trình thêm migration an toàn** · cách xử lý khi gặp lỗi · truy vấn mẫu |
| `docs/SECURITY.md` | Mô hình bảo mật cho người · **checklist thêm endpoint mới** · CSRF + ngoại lệ · upload · header + **cảnh báo default config có thể tắt header** · token trong URL · **danh sách nợ bảo mật** · checklist trước production |
| `docs/DEPLOYMENT.md` | **Hiện trạng hạ tầng (có thật không)** · biến môi trường · đóng gói · checklist production · **mục "Điều chưa xác minh"** · nợ kỹ thuật liên quan |

### 5.3 Nguyên tắc chống trùng lặp — BẮT BUỘC

```
Tài liệu NGƯỜI  = giải thích TẠI SAO, sơ đồ, ví dụ từng bước
Tài liệu AI     = đặc tả CHÍNH XÁC bao nhiêu, kèm file:line
```
Mỗi file người đọc phải **trỏ tới** file AI tương ứng để tra độ chính xác.
**KHÔNG** copy nội dung đặc tả sang bộ người đọc. Hai bộ trả lời hai câu hỏi khác nhau.

### 5.4 Cross-link bắt buộc

Mọi file mới phải liên kết chéo đúng. Sau khi viết xong, **chạy script kiểm tra mọi link resolve**
(ví dụ: duyệt file `.md`, trích tất cả `](...)`, bỏ qua `http`, kiểm tra `Test-Path`).
Sửa hết link hỏng rồi mới báo cáo.

## 6. NỘI DUNG BẮT BUỘC PHẢI CÓ TRONG TÀI LIỆU

Mọi mục sau phải xuất hiện, kèm evidence:

| Mục | Nguồn suy ra |
|---|---|
| Ngôn ngữ + phiên bản **thật** | build config + phiên bản runtime thực tế |
| Framework + phiên bản | build config (KHÔNG tin README) |
| Entry point | main file / start script |
| Cấu trúc source | cây thư mục thật |
| Kiến trúc + dependency direction | import/require graph |
| Danh sách endpoint/route | grep annotation/route decorator — **đếm chính xác** |
| Danh sách entity/bảng | đọc migration/model |
| Cơ chế auth | đọc security config, không suy luận |
| Trạng thái build/test | **chạy thật** |
| Migration hiện hữu | liệt kê đúng version, đánh số tiếp theo |
| Seed data | đọc script seed + điều kiện bật/tắt |
| Rủi ro đã biết | từ code + test skip |
| Deployment | trạng thái THẬT, không bịa |

## 7. BẪY THƯỜNG GẶP — đây là phần giá trị nhất, đọc kỹ

> Đây là danh sách lỗi **thực sự đã xảy ra** ở một dự án thật, không phải giả định.
> Trước khi viết, tự hỏi từng câu hỏi dưới đây về dự án đang làm.

### 7.1 Về phiên bản & cấu hình
- [ ] Tài liệu cũ nói phiên bản X, build config nói Y — cái nào đúng? **Chạy `--version` để xác nhận.**
- [ ] Tài liệu nhắc tới file config không tồn tại (ví dụ `application.properties` trong khi thực tế là `.yml`)? → verify bằng `ls`.
- [ ] Default profile có làm tắt security header không? → check logic rẽ nhánh theo profile, đừng chỉ đọc giá trị cấu hình.
- [ ] Tài liệu gọi database "in-memory demo" trong khi production dùng database server thật? → phân biệt rõ profile nào dùng gì.

### 7.2 Về tài liệu cũ
- [ ] Tài liệu nói "chưa có X / bước tiếp theo là thêm X" nhưng **X đã tồn tại**? → grep X trong code.
- [ ] Tài liệu khẳng định "không có endpoint loại X" nhưng endpoint **có** và đang được frontend gọi? → grep cả controller lẫn tầng gọi.
- [ ] Số lượng test ghi trong tài liệu đã cũ? → **đếm lại bằng cách chạy test**, đừng copy số cũ.
- [ ] Tài liệu giả định "phiên bản migration tiếp theo là N" nhưng N **đã dùng**? → liệt kê version thật.
- [ ] Có tài liệu mô tả trạng thái **trước** một lần refactor lớn? → gắn nhãn HISTORICAL, đừng xoá.
- [ ] Có absolute path máy cá nhân / credential thật trong tài liệu? → gỡ hoặc chuyển thành placeholder.

### 7.3 Về hành vi ẩn — chỗ dễ bỏ sót nhất
- [ ] Seeder/callback có **điều kiện bật** không? (ví dụ `matchIfMissing = false` ⇒ **mặc định KHÔNG chạy**)
  ⇒ Đếm chính xác dữ liệu seed thực tế. Hai tài liệu có thể ghi 5 vs 6 bản ghi — cả hai đều "đúng" với điều kiện khác nhau.
  ⇒ Có test nào assert con số này không? Nếu có, đó là bằng chứng mạnh nhất.
- [ ] **Exception nào chưa được khai handler?** Liệt kê tất cả exception class, đối chiếu danh sách
  `@ExceptionHandler` / middleware. Cái nào rơi vào catch-all sẽ trả status sai (thường 500 thay vì 400).
- [ ] Có chỗ nào **ghi state trực tiếp**, bypass state machine không? → tìm `.setStatus(` ngoài transition service.
- [ ] Có chỗ nào **set giá trị thẳng**, bypass validation/ledger/audit không? (vd hàm "set số lượng" trong kho)
- [ ] Có đường nào **bỏ qua** các check mà đường chính có? (vd 2 luồng thanh toán: 1 cái check ca, 1 cái không)
- [ ] Có enum constant nào **không bao giờ được gán**? → dead value, đừng mô tả như đang hoạt động.
- [ ] Có method public nào **không có caller**? → dead code.

### 7.4 Về security
- [ ] Liệt kê **chính xác** path nào được miễn CSRF và **tại sao**. Với mỗi path: có được bảo vệ bằng cơ chế khác không?
- [ ] Path state-changing + anonymous + CSRF-exempt + không rate limit ⇒ **lỗ hổng thật**, phải ghi.
- [ ] Có những endpoint **không** giới hạn tenant/branch không? Liệt kê `file:method` cụ thết.
  - Kiểm tra cả phía controller (đọc repo trực tiếp) lẫn phía service.
- [ ] Có **nhiều bản sao** của logic "người dùng hiện tại / tenant hiện tại" không? → nêu là rủi ro tương lai.
- [ ] Upload: có kiểm tra magic byte không? tên file có do client kiểm soát không? phục vụ ở cùng origin không?
  Nếu CSP cho phép `script-src 'unsafe-inline'` ⇒ **CSP không chống được XSS** — phải nói thẳng.
- [ ] Token đối tác công khai: có hạn dùng không? có thu hồi không? có trong URL không? có rate limit không?
- [ ] So sánh token có **constant-time** không? Nếu delegate cho DB ⇒ **không** mô tả là constant-time.
- [ ] Có endpoint nào trả HTML lỗi thay vì JSON (REST)? → ghi như contract mismatch.

### 7.5 Về database
- [ ] Migration nào đã dùng? Phiên bản kế tiếp là bao nhiêu? → liệt kê đúng.
- [ ] Có **constraint chỉ khai ở model/ORM mà không có trong SQL** không?
  (ORM `validate` thường **không** kiểm tra UNIQUE / nullability ⇒ constraint đó không tồn tại thật.)
- [ ] Có enum nào **không có CHECK constraint** không? ⇒ DB nhận giá trị lạ.
- [ ] Có cột **reserved word** không? ⇒ native SQL phải quote.
- [ ] Có DDL riêng cho một engine không? Nếu đặt nhầm chỗ ⇒ test sẽ hỏng.
- [ ] Engine nào dùng ở profile nào? Có `ddl-auto` nguy hiểm không (`update`/`create`)?
- [ ] Có bao nhiêu index? Migration nào tạo?

### 7.6 Về quy trình
- [ ] **Test nào bị skip?** Vì sao? Hệ quả: phần nào **chưa** được kiểm chứng runtime?
- [ ] `git status` hiện `D` (deleted) ⇒ **có thể là chuyển vị trí, không phải xoá**.
  → Kiểm tra bằng `git hash-object <đường dẫn mới>` so với `git rev-parse HEAD:<đường dẫn cũ>`.
  **Đừng** kết luận "file bị xoá" khi chưa kiểm tra.
- [ ] Có file log / artifact / secret **đã bị commit nhầm** không? → báo cáo, đừng tự xoá.
- [ ] Có CI/CD, Dockerfile, deploy script thật không? → nếu **không có**, nói rõ "chưa có",
  đừng viết hướng dẫn như thể đã có sẵn.
- [ ] Có môi trường riêng nào cần Docker/toolchain chưa có? → nêu rõ để người đọc biết phần nào chưa kiểm chứng.

## 8. TỰ KIỂM TRA TRƯỚC KHI BÁO CÁO

- [ ] Mọi link trong mọi file mới **đều resolve** (chạy script, không đoán)
- [ ] Mọi `file:line` đều **tồn tại** thật
- [ ] `git status` xác nhận **chỉ `.md` thay đổi**, không file code nào bị đụng
- [ ] Không còn absolute path máy cá nhân
- [ ] Không còn credential thật (chỉ placeholder hoặc tên biến)
- [ ] Không còn claim "chưa có X" trong khi X đã tồn tại
- [ ] Số liệu test/build **khớp** với kết quả chạy thật
- [ ] Không recommendation nào bị viết như fact
- [ ] Mọi claim đều có nhãn mức độ chắc chắn
- [ ] Hai bộ tài liệu **không trùng nội dung** (chỉ liên kết chéo)
- [ ] Báo cáo cuối **liệt kê phần chưa verify**, không chỉ liệt kê phần đã làm

## 9. BÁO CÁO CUỐI — đúng 10 mục này

```text
1.  INVENTORY TÀI LIỆU
    Mọi file .md đang có + tình trạng (giữ / sửa / deprecated / hủy)

2.  CONTRADICTION TÌM ĐƯỢC
    Bảng: claim cũ | thực tế | evidence | đã xử lý chưa

3.  FILE MỚI / ĐÃ SỬA
    Danh sách + dòng + mục đích

4.  FILE DEPRECATED / MERGED
    File | lý do | thay bằng bằng gì

5.  SOURCE-OF-TRUTH HIERARCHY
    Thứ tự đã thiết lập

6.  FACT ĐÃ VERIFY
    Liệt kê, có evidence

7.  CHƯA VERIFY
    Liệt kê + lý do cụ thể (môi trường, thiếu tool, ...)

8.  VẤN ĐỀ CÒN TỒN TẠI
    Bug / security debt / technical debt / câu hỏi mở — có ID + evidence

9.  VALIDATION ĐÃ CHẠY
    Link check, build/test thật + kết quả thật, xác nhận không đụng code

10. TỐI ƯU CÔNG SỨC
    Số lần đọc file, số lần search, số subagent, cách quyết định dùng subagent
```

---

## GỢI Ý CHO NGƯỜI DÙNG

### Chạy một dự án lớn: hãy chia 2–3 lượt, đừng làm tất cả trong 1 lượt

| Lượt | Việc | Đầu ra |
|---|---|---|
| **1** | Audit + build bộ **AI** | `AGENTS.md` + `docs/AI_*.md` |
| **2** | Sửa mâu thuẫn tài liệu cũ | Banner `DEPRECATED` / sửa claim sai |
| **3** | Viết bộ **người** | `docs/README.md` + `docs/*.md` |

Lý do: mỗi lượt có thể kiểm tra lại kết quả lượt trước bằng code thật.
Làm hết một lượt sẽ dễ tích tụ sai sót không ai sửa.

### Khi nào dùng subagent

Dùng subagent cho **nghiên hành động lập** ≥3 khu vực (ví dụ: domain / database / security là
3 nhánh độc lập). **Đừng** dùng cho task tuần tự — chỉ tốn thêm chi phí điều phối.

Sau khi subagent trả kết quả: **tự đối chiếu 1 chi tiết cụ thể** (1 dòng code, 1 giá trị)
trước khi tin toàn bộ. Subagent cũng có thể báo sai phạm vi.

### Sai lầm phổ biến nhất của AI khi làm nhiệm vụ này

1. Copy số liệu test cũ từ README mà không chạy lại
2. Tin tài liệu cũ về những thứ đã được implement
3. Kết luận "file bị xoá" khi thực ra file được chuyển chỗ
4. Mô tả constraint của ORM như thể DB thật sự enforce
5. Viết đề xuất kiến trúc vào giữa phần mô tả trạng thái hiện tại
6. Bỏ qua việc kiểm tra link hỏng sau khi tạo nhiều file

# ═══════════════════════════════════════════════════════════════
# KẾT THÚC PROMPT
# ═══════════════════════════════════════════════════════════════