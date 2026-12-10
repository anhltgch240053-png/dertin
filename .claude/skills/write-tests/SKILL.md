---
name: write-tests
description: Viết unit test (Vitest + Testing Library) và e2e test (Playwright cho Electron) cho PawMatch. Dùng khi thêm/sửa logic hoặc UI, hoặc khi được yêu cầu "viết test".
---

# Viết test

## Unit – `tests/unit/*.test.ts(x)`
- Logic `src/lib/*`: test input/output thuần, gồm case biên (mảng rỗng, chuỗi hoa/thường, dữ liệu thiếu).
- Component: `render(<X />)`, query bằng `getByRole` / `getByLabelText`, tương tác bằng `userEvent`.
- Code Electron (`electron/*.cjs`): import bằng `createRequire`, inject dependency (vd. `client` của Anthropic) để mock – **không gọi API thật**.
- Chạy: `npm test` (hoặc `npx vitest run tests/unit/<file>`).

## E2E – `tests/e2e/*.spec.ts`
- Dùng `_electron.launch({ args: ['.'] })`, luôn đặt `ANTHROPIC_API_KEY: ''` để chatbot chạy offline, ổn định.
- Mỗi luồng chính (quẹt → match → chat → hẹn) có 1 test.
- Chạy: `npm run test:e2e` (build trước). Trên Linux/CI cần `xvfb-run`.

## Quy tắc
- Tên test bằng tiếng Việt mô tả hành vi.
- Test phải xanh trước khi commit; không `skip` test để qua CI.
