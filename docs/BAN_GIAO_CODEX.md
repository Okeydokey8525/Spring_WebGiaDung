# Handoff brief for Codex: HomeStore, batch 3C

> Bản giao việc cho Codex (viết tiếng Anh để Codex đọc chính xác). Dán mục "Prompt to paste" ở cuối file vào Codex.
> Cập nhật: 2026-12-27.

## 1. What this project is

HomeStore is the web shop "Gia Dụng Trâm Anh": household goods, rural customers, almost all on phones. The owner's aunt
sells on it and is not used to computers, so she should only have to post goods and handle orders. The project owner
speaks Vietnamese. Reply to them in Vietnamese, in simple words, with concrete examples.

- `homestore-api`: Spring Boot 4.1, Java 17, SQL Server 2022 in Docker, Flyway.
- `homestore-web`: Next.js 16.3, React 19, Tailwind 4. No test runner.

## 2. Read first, in this order

1. `AGENTS.md`: hard rules and forbidden actions.
2. `CLAUDE.md`: architecture that spans many files. Codex does not load this file by itself, so open it.
3. `docs/KE_HOACH_PHAT_TRIEN.md`: decisions already made and the list of batches.
4. `docs/AI_CURRENT_STATE.md`: what really works, known issues `KI-xx`.
5. `homestore-web/AGENTS.md`: this Next.js differs from older versions. Read `node_modules/next/dist/docs/` before using a
   new Next pattern.

## 3. State on 2026-12-27

- Batches 1, 2A, 2B, 3A and 3B are done. Check `git status` first: if they are still uncommitted, stop and ask the owner to
  commit them before you change anything.
- Migrations up to `V26` are applied and must never be edited. The next one is `V27`.
- Roles shown to people: **Quản trị viên** (`ADMIN`, opens everything) and **Bán hàng** (`STAFF`). A new Bán hàng account
  starts with all 8 parts ticked; the admin can untick parts. The server only knows the parts (`StaffPart`).
- Lint has 8 errors and 3 warnings in old files. Do not add new ones.

## 4. Work to do: batch 3C

Do the items in this order. After items 1 and 2, stop and show the owner before continuing.

| # | Item | Done when |
|---|---|---|
| 1 | "Vừa bán 1 cái": while someone edits a product, a customer buys it. Tell the editor how many were just sold | Saving a stock number that was read before a sale shows the notice and the current number, and does not silently overwrite. The number the person types and confirms is final. No automatic adding or subtracting, no "Nhập thêm" button |
| 2 | 2 banners above the product list `/products` | The shop picks them in `/admin/banners`, using the existing banner storage. No banner, no empty space |
| 3 | Specifications per child category | A child category can have its own specs and also shows those of its parent. Existing products keep theirs |
| 4 | Guess the category from the product name while posting | Runs in SQL or Java, free, no AI service. Prefilled, and the person can always change it. An unsure guess stays empty |
| 5 | Quick posting from a pasted Facebook text | Fills name, price, quantity and description only when the text states them. Anything not found stays empty |
| 6 | List of newly posted goods | Newest first, in the admin site, so the person can check what was posted today |
| 7 | Split the long `/admin/shop` form into parts | Each part can be saved without retyping the others |

Not in this batch: 3D (20,000-product load test, automatic backup, SQL Server Express), 4 (search and Google), 5 (footer and
policy pages), 6 (Tết theme), several branches.

## 5. Rules from the project owner

- Plan first: say what you will change, wait for approval, then work. One batch at a time.
- Never invent promotions, stars, sold counts, policies, specifications, phone numbers or bank accounts. Missing data means the
  block is hidden or the field stays empty.
- Never suggest a shipping fee. No fake countdowns, no popups.
- Phone first: check 390 and 320 px as well as 1440 px. No sideways scrolling, buttons at least 44 px high, input text at least
  16 px. Admin screens reuse `features/admin/goods/components/styles.ts`.
- Do not delete files: move them to an archive folder and say so. Make a dated backup before changing data.
- Never print, copy or commit values from `infrastructure/.env` or any password. Do not read `GhiChu.txt`, `CREDENTIALS.md`,
  `RUNBOOK.md`.
- `C:\WebsiteBackup_HHM` is read only. Learn layout from it; copy no code, pictures, logos or text.
- Commit only when the owner says so, never push. No "Co-Authored-By" or AI signature in commits.
- Ask before downloading files or installing packages.

## 6. Commands and traps

```powershell
# Docker Desktop must be running. The API loads infrastructure/.env by itself.
.\run-api.ps1          # http://localhost:18080
.\run-web.ps1          # http://localhost:3000

cd homestore-web; npm run typecheck; npm run lint; npm run build
```

Backend tests use the real SQL Server database `HomeStoreTestDb`. `CLAUDE.md` shows how to load the environment variables and
how to run one class or one method. Do not run `mvn test` while the API is running: it replaces the classes the API is using.

- A new admin endpoint is for admins only until you add an `ownerOr(...)` line in `SecurityConfig`, a row in
  `StaffIntegrationTests` and the `part` in `admin-navigation.ts`.
- Price, stock, order cancelling and promotion changes made by shop people must go through `ShopChangeLog`.
- Every stock change goes through `InventoryService.lockInventoryItem()`.

## 7. How to report

For each item: files changed, test numbers as printed, screenshots at 390 and 1440 px, what was not checked. Say FAIL when
something fails. Then update `docs/AI_CURRENT_STATE.md`, `docs/AI_CHANGELOG.md`, `docs/KE_HOACH_PHAT_TRIEN.md` and any other
`docs/AI_*` file the change touches.

## Prompt to paste

```text
Read docs/BAN_GIAO_CODEX.md completely, then the files listed in its section 2. Do not change anything yet.
Check git status and tell me if there is uncommitted work. Then present a plan for items 1 and 2 of batch 3C in Vietnamese:
what exists now, which files you will change, how you will test it, and your questions. Wait for my approval before editing.
```
