# DESIGN.md – PawMatch Design System

> Định dạng theo Google Stitch DESIGN.md. Nguồn sự thật cho UI. Token tương ứng: `src/styles/tokens.css`.
> Khi thiết kế màn hình mới trong Stitch, import file này để Stitch giữ đúng style; khi export từ Stitch, cập nhật lại file này.

## 1. Visual theme & atmosphere
Ấm áp, vui tươi, đáng tin. Cảm giác "công viên chó mèo buổi sáng": nền kem, điểm nhấn coral, các thẻ bo tròn mềm.
Giọng văn thân thiện, tiếng Việt, emoji 🐾 dùng vừa phải. Desktop-first, cửa sổ tối thiểu 960×640.

## 2. Color palette & roles
| Token | Hex | Vai trò | Contrast |
|---|---|---|---|
| `--color-primary` | #C8432C | CTA chính, nút Like, nav đang chọn | chữ trắng 4.89:1 ✅ AA |
| `--color-primary-strong` | #B93A24 | Hover/pressed của primary | 5.69:1 |
| `--color-primary-soft` | #FDE4DD | Nền hover, bubble của user | — |
| `--color-secondary` | #13786A | Match, thành công, nút PawPal | chữ trắng 5.35:1 ✅ |
| `--color-secondary-soft` | #D6F0EB | Bubble của bot | — |
| `--color-accent` / `-ink` | #FFE7C7 / #7A3E00 | Chip sở thích, nhãn | 6.96:1 ✅ |
| `--color-bg` | #FFF8F1 | Nền app | — |
| `--color-surface` | #FFFFFF | Thẻ, sidebar, panel | — |
| `--color-ink` | #2B1D16 | Chữ chính | 15.46:1 ✅ AAA |
| `--color-ink-muted` | #6B5A50 | Chữ phụ | 6.23:1 ✅ |
| `--color-border` | #EADBD0 | Viền, divider | — |
| `--color-pass` | #4A5568 | Nút Pass (bỏ qua) | chữ trắng 7.53:1 |
| `--color-focus` | #2563EB | Focus ring | — |

Quy tắc: tối đa **1 nút primary** mỗi vùng; Like = primary, Pass = pass/ghost, Match = secondary. Không dùng màu là tín hiệu duy nhất (kèm icon/chữ).

## 3. Typography
- Font: **Be Vietnam Pro** (hỗ trợ dấu tiếng Việt), fallback `system-ui, Segoe UI`.
- Thang: 12 / 14 / 16 (body) / 20 / 28 (H1) / 36 (hero). Line-height 1.5.
- Weight: 400 body, 500 nhãn/nav, 700 tiêu đề và nút.

## 4. Spacing & layout
- Lưới 4px: `--space-1..7` = 4, 8, 12, 16, 24, 32, 48.
- Layout: sidebar 240px cố định + vùng nội dung max 960px, padding 32px.
- Swipe card: 380×520, căn giữa; nút hành động bên dưới cách 24px.

## 5. Shape & elevation
- Bo góc: 8 (input nhỏ), 12 (nav, input), 20 (card), pill (nút, chip).
- Đổ bóng: `--shadow-card` cho thẻ, `--shadow-float` cho FAB/modal.

## 6. Components
| Component | Spec |
|---|---|
| Button | `.btn` + `--primary` / `--secondary` / `--ghost` / `--danger` (primary-strong, chữ trắng 5.69:1) / `--icon` (nút chỉ có icon, bắt buộc `aria-label`). Pill, padding 12×24, chữ 700. Disabled giảm opacity 0.5. |
| Card | `.card`: nền surface, radius 20, shadow-card, padding 24. |
| Chip | `.chip`: nền accent, chữ accent-ink, radius pill, 14px. Dùng cho sở thích/loài. |
| Sidebar nav | `.nav-item`, trạng thái chọn dùng `aria-current="page"`. |
| Swipe card (TODO) | Ảnh thú cưng full-bleed trên, tên + tuổi + giống, chip sở thích, badge % hợp nhau (secondary). |
| Match modal (TODO) | Overlay, 2 avatar chồng nhau, tiêu đề "It's a Pawty! 🎉", CTA "Nhắn tin ngay". |
| PawPal chat | FAB secondary góc phải dưới; panel 360px; bubble bot = secondary-soft, user = primary-soft. |
| Empty state | `.empty-state`: emoji lớn + 1 câu + 1 CTA. |
| Avatar | `PetAvatar` / `.avatar`: tròn 56px, nền accent. Không có ảnh hoặc ảnh lỗi → icon theo loài (🐶 🐱 🐰 🐦 🐾). |
| Badge | `.badge--score` (secondary, "85% hợp" – luôn kèm chữ, không chỉ màu), `.badge--unread` (primary, "2 tin mới"). |
| Match card | `.card.match-card` trong lưới `.match-grid` (cột tối thiểu 288px): avatar + tên + thú cưng + nơi ở, badge điểm, xem trước tin nhắn cuối, lịch hẹn sắp tới, hàng nút: **Nhắn tin** (primary duy nhất của thẻ), **Hẹn đi chơi** (ghost), `⋯` (icon). |
| Menu | Nút `⋯` có `aria-haspopup="menu"` + `aria-expanded`; `.menu` nổi dưới nút, `.menu-item`, mục nguy hiểm `.menu-item--danger`. Esc / bấm ra ngoài để đóng. |
| Confirm dialog | `ConfirmDialog`: nền `--color-overlay`, `.card.dialog` rộng tối đa 432px, focus vào nút Huỷ khi mở, Tab đi vòng trong hộp thoại, Esc đóng, đóng xong trả focus. Nút xác nhận `--danger`. Dùng cho mọi hành động không hoàn tác được. |

## 7. Motion
- `--duration-fast` 120ms (hover), `--duration-base` 220ms (chuyển cảnh, lật thẻ). Easing `cubic-bezier(0.2,0.8,0.2,1)`.
- Swipe: thẻ xoay tối đa 15° theo hướng kéo. Tắt hết khi `prefers-reduced-motion`.

## 8. Tiêu chí design (checklist review)
1. **Phân cấp thị giác** rõ: 1 hành động chính / màn hình.
2. **Nhất quán**: chỉ dùng token; cùng loại hành động cùng style.
3. **Accessibility**: WCAG AA, điều khiển bằng bàn phím (← Pass, → Like), aria-label, focus-visible.
4. **Phản hồi**: mọi hành động có trạng thái loading / thành công / lỗi.
5. **Khoảng trắng** theo lưới 4px, không nhồi nhét.
6. **Ngôn ngữ** ngắn, thân thiện, tiếng Việt có dấu.
