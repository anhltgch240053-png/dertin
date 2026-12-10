# CLAUDE.md – PawMatch

> Luật làm việc cho Claude (và cả nhóm). Đọc file này trước mỗi task.

## Dự án
PawMatch là **desktop app** kiểu Tinder cho người nuôi thú cưng: quẹt để tìm người nuôi cùng loài / cùng sở thích,
match, nhắn tin và **hẹn nhau đi chơi cùng thú cưng** (playdate). Có chatbot AI **PawPal** hỗ trợ người dùng.

## Tech stack
- Electron 45 (main: `electron/*.cjs`, CommonJS) + React 19 + TypeScript + Vite (renderer: `src/`)
- AI: Anthropic SDK, gọi **chỉ từ main process** (`electron/assistant.cjs`). Key đọc từ `.env` → `ANTHROPIC_API_KEY`.
- Test: Vitest + Testing Library (unit), Playwright `_electron` (e2e)
- Lint: ESLint flat config, `tsc --noEmit`

## Lệnh
| Việc | Lệnh |
|---|---|
| Chạy dev (desktop) | `npm run dev` |
| Chạy UI trên browser | `npm run dev:web` |
| Unit test | `npm test` |
| E2E test | `npm run test:e2e` |
| Kiểm tra đủ trước khi PR | `npm run test:all` |
| Đóng gói | `npm run dist` |

## Cấu trúc
```
electron/        main process, preload, assistant (AI) – Node
src/lib/         types, logic thuần (matching…), api bridge – KHÔNG import React
src/components/  UI dùng chung (Button, Card…)
src/features/<x> mỗi tính năng 1 thư mục = 1 nhánh của 1 thành viên
src/styles/      tokens.css (design tokens) + global.css
tests/unit, tests/e2e
docs/DESIGN.md   design system (Stitch)
```

## Luật code (BẮT BUỘC)
1. **Bảo mật Electron**: giữ `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`, chặn điều hướng / cửa sổ mới (`electron/security.cjs`), 1 bản chạy duy nhất. Renderer chỉ dùng `api` từ `src/lib/api.ts` (hợp đồng v1 ở `src/lib/contract.ts`; method chưa có trong Electron tự dùng mock). Thêm IPC mới = thêm ở cả `main.cjs` và `preload.cjs`.
2. **Không bao giờ** đưa API key vào renderer, commit `.env`, hay log key.
3. **Design system**: chỉ dùng biến trong `src/styles/tokens.css`. Không hard-code màu/px lẻ. Component mới phải đạt WCAG AA (contrast ≥ 4.5:1, có focus-visible, có aria-label cho nút icon). Xem `docs/DESIGN.md`.
4. Logic thuần đặt trong `src/lib/` và **phải có unit test**. Mỗi feature có ít nhất 1 test render/tương tác.
5. TypeScript strict, không dùng `any` nếu không có comment giải thích.
6. Text hiển thị bằng **tiếng Việt**, tên biến/hàm bằng tiếng Anh.
7. Không thêm dependency mới khi chưa ghi lý do trong PR.

## Phương pháp phát triển
- **Spec trước, code sau**: mỗi task bắt đầu bằng việc cập nhật TODO trong page placeholder hoặc mô tả trong PR.
- **TDD nhẹ**: viết test cho logic trong `src/lib` trước khi code.
- Làm việc nhỏ, commit nhỏ. Chạy `npm run test:all` xanh trước khi mở PR.

## Git workflow
- `main` luôn chạy được và test xanh. Không push thẳng lên `main`.
- Mỗi thành viên làm trên nhánh của mình (xem `docs/TEAM.md`), xong thì mở PR → review → **merge về main**.
- Commit theo Conventional Commits: `feat(discover): ...`, `fix(chat): ...`, `test: ...`, `docs: ...`, `chore: ...`.
- Rebase/merge `main` vào nhánh mình thường xuyên để tránh conflict.

## Skills & MCP
- Skills ở `.claude/skills/` (lưu local trên máy mỗi người, không commit – xem `.gitignore`) – dùng `new-feature` khi bắt đầu tính năng, `ui-component` khi làm UI, `write-tests` khi viết test, `electron-ipc` khi thêm IPC.
- MCP servers khai báo ở `.mcp.json` (GitHub, Playwright, Context7, Stitch). Token đặt trong biến môi trường, không ghi vào file.
