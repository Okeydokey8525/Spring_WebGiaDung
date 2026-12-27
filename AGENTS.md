# AGENTS.md — HomeStore

> **Entry point cho AI coding agent.** Đọc file này trước. Chi tiết đặc tả nằm ở `docs/AI_*.md`.
> Không sửa file này tùy ý — nó là index, mọi thay đổi phải cập nhật `docs/AI_CHANGELOG.md`.

## 1. Project

| Mục | Giá trị | Evidence |
|---|---|---|
| Tên | HomeStore — web bán hàng đồ gia dụng | `README.md:3` |
| Backend | `homestore-api` — Spring Boot **4.1.0**, Java **17** | `homestore-api/pom.xml:8,30` |
| Frontend | `homestore-web` — Next.js **16.3.0**, React **19.2.8**, TypeScript, Tailwind **4** | `homestore-web/package.json:15-17,27` |
| Database | Microsoft SQL Server 2022 (Docker), Flyway **12.4.0** | `infrastructure/docker-compose.yml:3`, `homestore-api/pom.xml:55,59` |
| Security | Spring Security **7.1.0**, session cookie + CSRF (không JWT) | `homestore-api/pom.xml:43`, `identity/security/SecurityConfig.java` |
| Backend port | `18080` | `homestore-api/src/main/resources/application.yaml:2` |
| Web port | `3000` | `homestore-web/package.json:6` (`next dev`) |

## 2. Source-of-truth hierarchy

Khi tài liệu mâu thuẫn nhau, theo đúng thứ tự này:

```
1. Executable source code + build config   (nguồn sự thật tuyệt đối)
2. Test                                    (hành vi được bảo vệ)
3. Flyway migration / schema SQL
4. Runtime config + biến môi trường
5. Quy tắc dự án (AGENTS.md, docs/AI_*.md)
6. README / HOW_TO_RUN.md                  (tính năng cho người)
7. Tài liệu lịch sử trong docs/*.md        (bối cảnh, KHÔNG phải spec)
```

> `docs/AI_WORK_OPTIMIZATION_RULE.md`, `docs/nguyen-tac-lam-viec-dai.md`, `docs/PROMPT_TEMPLATE_AI_DOCS.md` là
> **tài liệu quy trình**, không mô tả hệ thống.

## 3. Kiến trúc tóm tắt

Backend là **Modular Monolith**, package-by-feature, 4 tầng: `api` → `application` → `domain` → `infrastructure`.
Root package `vn.homestore.api`, 8 bounded context: `catalog` (8 sub-module), `identity`, `inventory`, `cart`, `order`, `content` (banner, tin tức), `shop` (thông tin shop, bật tắt nhận đơn, nhật ký thay đổi), `common`.

Frontend gọi backend **qua Next.js rewrite** `/api/backend/:path*` → `${HOMESTORE_API_ORIGIN}/api/:path*`
(`homestore-web/next.config.ts:8-15`) ⇒ **same-origin, không cần CORS**.

Luồng chính: Browser → Next rewrite → Spring Security filter chain → Controller → Service → Repository → SQL Server.

## 4. Lệnh (đã verify — xem `docs/AI_CURRENT_STATE.md`)

```powershell
# Backend — compile test (KHÔNG cần DB)
cd homestore-api; .\mvnw.cmd -B -o test-compile          # VERIFIED: BUILD SUCCESS

# Backend — chạy test (CẦN SQL Server đang chạy)
cd homestore-api; .\mvnw.cmd test                        # VERIFIED 2026-12-27: 411/411

# Frontend
cd homestore-web; npm run typecheck                      # VERIFIED: exit 0
cd homestore-web; npm run build                          # VERIFIED: exit 0
cd homestore-web; npm run lint                           # VERIFIED: FAIL, 8 errors + 3 warnings (có từ trước)
```

## 5. Quy tắc bắt buộc khi sửa code

1. **Chỉ sửa migration mới.** Migration đã apply là bất biến. Sửa sai ⇒ viết `V<n+1>` mới.
2. **Không đổi `ddl-auto`.** Phải giữ `none` (`application.yaml:28`). Hibernate không được tạo schema.
3. **Không bỏ `clean-disabled: true`.** (`application.yaml:23`)
4. **DTO là hợp đồng.** JPA entity không được trả thẳng ra REST controller.
5. **Endpoint mới phải khai báo trong `SecurityConfig.securityFilterChain`.** `anyRequest().denyAll()` là mặc định — endpoint không khai báo sẽ trả 403.
6. **State-mutating endpoint cần CSRF.** Lấy token qua `GET /api/v1/auth/csrf`, gửi ở header trả về.
7. **Tiền tệ dùng `BigDecimal`.** Không dùng `double`/`float`.
8. **Lỗi trả `application/problem+json`** qua `GlobalExceptionHandler` hoặc `ApiSecurityProblemWriter`. Không tự chế JSON lỗi.

Chi tiết đầy đủ: [`docs/AI_RULES.md`](docs/AI_RULES.md).

## 6. Cấm KHÔNG được

| # | Hành động cấm | Vì sao |
|---|---|---|
| 1 | Sửa/xoá file migration `V<n>__*.sql` đã apply | Mất tính bất biến schema |
| 2 | Đặt `spring.jpa.hibernate.ddl-auto` ≠ `none` | Hibernate đè schema, mất Flyway history |
| 3 | Thêm `allowedOrigins("*")` hoặc bật CORS wildcard | `docs/backend-architecture.md:64` |
| 4 | Commit bất kỳ secret nào (password, token, `.env` thật) | `.gitignore` đã chặn; không được bypass |
| 5 | Đổi cổng 18080 hoặc rewrite `/api/backend/` mà không cập nhật cả 2 vế | Hỏng toàn bộ frontend↔backend |
| 6 | Hardcode mật khẩu/email tài khoản trong source | Đã xảy ra, xem `AI_SECURITY.md` S1 |
| 7 | Xoá `RequestCorrelationFilter` khỏi test setup | Mất test contract `X-Request-Id` |
| 8 | Dùng `findAll()` rồi filter trong vòng lặp ở tầng application | Đã gây lỗi hiệu năng, xem `AI_DOMAIN_RULES.md` |
| 9 | Sửa `docs/*.md` cũ để "làm cho khớp" | Sửa claim sai trong docs, không sửa code theo docs sai |

## 7. Workflow trước khi sửa code

```
1. Đọc docs/AI_CURRENT_STATE.md — trạng thái thật + known issue đang mở
2. Đọc docs/AI_ARCHITECTURE.md nếu chạm vào tầng/dependency
3. Đọc docs/AI_SECURITY.md nếu chạm vào auth/cart/order
4. Grep caller/callee thật — không đoán
5. Kiểm tra migration kế tiếp đã dùng chưa
6. Thay đổi nhỏ nhất, giữ hành vi
7. Validate: typecheck/lint/build/test theo phạm vi
8. Cập nhật docs/AI_* + docs/AI_CHANGELOG.md
```

Chi tiết: [`docs/AI_WORKFLOW.md`](docs/AI_WORKFLOW.md).

## 8. Bản đồ tài liệu

### Cho AI agent

| File | Trả lời câu hỏi |
|---|---|
| [`docs/AI_PROJECT_CONTEXT.md`](docs/AI_PROJECT_CONTEXT.md) | Dự án này là gì, phạm vi, actor, module |
| [`docs/AI_RULES.md`](docs/AI_RULES.md) | Luật coding/architecture/security/money/test |
| [`docs/AI_ARCHITECTURE.md`](docs/AI_ARCHITECTURE.md) | Tầng, dependency direction, boundary |
| [`docs/AI_SECURITY.md`](docs/AI_SECURITY.md) | Ma trận authorization, CSRF, nợ bảo mật |
| [`docs/AI_DATABASE.md`](docs/AI_DATABASE.md) | 29 bảng, 34 FK, 36 index, migration rule |
| [`docs/AI_DOMAIN_RULES.md`](docs/AI_DOMAIN_RULES.md) | Business rule, vòng đời thực thể |
| [`docs/AI_CURRENT_STATE.md`](docs/AI_CURRENT_STATE.md) | Trạng thái thật, known issue, kết quả validate |
| [`docs/AI_WORKFLOW.md`](docs/AI_WORKFLOW.md) | Quy trình trước/trong/sau khi sửa |
| [`docs/AI_CHANGELOG.md`](docs/AI_CHANGELOG.md) | Lịch sử thay đổi kiến trúc + quyết định đang hiệu lực |

### Cho người

| File | Nội dung |
|---|---|
| [`docs/KE_HOACH_PHAT_TRIEN.md`](docs/KE_HOACH_PHAT_TRIEN.md) | **Làm gì tiếp theo**, quyết định của chủ dự án |
| [`docs/BAN_GIAO_CODEX.md`](docs/BAN_GIAO_CODEX.md) | Bản giao việc đợt 3C cho Codex |
| [`docs/THUONG_HIEU_VA_NOI_DUNG.md`](docs/THUONG_HIEU_VA_NOI_DUNG.md) | Tên shop, giọng văn, ảnh, bài viết |
| [`docs/PHAP_LY_VAN_HANH.md`](docs/PHAP_LY_VAN_HANH.md) | Điều kiện trước khi mở bán, sao lưu |
| [`docs/README.md`](docs/README.md) | Entry point, đọc gì trước |
| [`docs/ONBOARDING.md`](docs/ONBOARDING.md) | Cấu trúc, "sửa X thì mở file nào" |
| [`docs/DEVELOPMENT.md`](docs/DEVELOPMENT.md) | Cài đặt, chạy, lệnh, troubleshooting |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | Sơ đồ Mermaid, luồng chính |
| [`docs/DOMAIN.md`](docs/DOMAIN.md) | Nghiệp vụ, state diagram |
| [`docs/DATABASE.md`](docs/DATABASE.md) | Bảng theo nhóm nghiệp vụ, thêm migration |
| [`docs/SECURITY.md`](docs/SECURITY.md) | Mô hình bảo mật, checklist |
| [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) | Hạ tầng thật, phần chưa xác minh |

Hai bộ tách biệt: **AI = đặc tả chính xác kèm `file:line`**, **người = giải thích + sơ đồ**. Không copy nội dung qua lại.
