---
name: ui-component
description: Tạo hoặc sửa component React cho PawMatch theo design system (docs/DESIGN.md, tokens.css) và tiêu chí accessibility. Dùng cho mọi việc UI.
---

# UI component theo design system

Trước khi code, đọc `docs/DESIGN.md` (mục Components) và `src/styles/tokens.css`.

## Checklist
- [ ] Chỉ dùng `var(--color-*)`, `var(--space-*)`, `var(--radius-*)`, `var(--font-size-*)`. Thiếu token → thêm vào `tokens.css` + `DESIGN.md`, không hard-code.
- [ ] Dùng class có sẵn trước (`.btn--primary`, `.card`, `.chip`…) rồi mới tạo class mới.
- [ ] Phân cấp rõ: 1 CTA chính (primary) mỗi màn hình; hành động phụ dùng ghost/secondary.
- [ ] Contrast ≥ 4.5:1 cho chữ thường; nút chỉ có icon phải có `aria-label`.
- [ ] Điều khiển được bằng bàn phím; không xoá outline `:focus-visible`.
- [ ] Animation dùng `--duration-*`, tôn trọng `prefers-reduced-motion`.
- [ ] Trạng thái rỗng / đang tải / lỗi đều có UI.
- [ ] Text tiếng Việt, ngắn, thân thiện (giọng PawMatch: vui, ấm áp, có emoji vừa phải).
- [ ] Viết test bằng Testing Library, query theo role/label (không theo class).
