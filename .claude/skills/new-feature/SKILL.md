---
name: new-feature
description: Bắt đầu một tính năng mới của PawMatch (discover, matches, chat, playdates, profile) đúng cấu trúc, nhánh git và test. Dùng khi được yêu cầu "làm tính năng X".
---

# Tạo tính năng mới

1. Xác định nhánh trong `docs/TEAM.md`. Nếu chưa ở đúng nhánh: `git switch <nhánh>` rồi `git merge main`.
2. Đọc TODO trong `src/features/<feature>/*Page.tsx` – đó là spec. Hỏi lại nếu mơ hồ.
3. Kiểu dữ liệu mới → thêm vào `src/lib/types.ts` trước.
4. Logic thuần (lọc, tính điểm, sắp xếp) → `src/lib/<tên>.ts` + test `tests/unit/<tên>.test.ts` (viết test trước).
5. UI → các component trong `src/features/<feature>/`, dùng skill `ui-component`.
6. Cần dữ liệu/OS từ main process → dùng skill `electron-ipc`.
7. Thêm 1 test render/tương tác cho page và cập nhật `tests/e2e/app.spec.ts` nếu có luồng chính mới.
8. `npm run test:all` xanh → commit `feat(<feature>): ...` → mở PR vào `main`.
