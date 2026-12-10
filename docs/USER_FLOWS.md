# User flows and interface

Home for: screens, navigation, swipe rules, keyboard, the PawPal widget and window behaviour.
Related: [PRD](PRD.md) for the reasons, [ARCHITECTURE](ARCHITECTURE.md) for the calls behind each action,
[DESIGN](DESIGN.md) for colours, spacing and components.
Back to the [index](../CLAUDE.md).

Wording in the wireframes is an example. The final Vietnamese text lives in `src/features/`.
On `main` today every page is a **placeholder** with a TODO list; this page describes the target.

## 1. Navigation map

```mermaid
flowchart TD
    Launch([Start the app]) --> HasProfile{Profile exists?}
    HasProfile -->|no| Onboard[Onboarding: owner + first pet]
    HasProfile -->|yes| Discover
    Onboard --> Discover

    Discover[🐾 Khám phá - swipe deck]
    Matches[💞 Match]
    Chat[💬 Tin nhắn]
    Playdates[📅 Hẹn đi chơi]
    Profile[🙂 Hồ sơ]
    Pawty{{It's a Pawty! modal}}
    PawPal[[🐾 PawPal panel - on every screen]]

    Discover -->|like + likes you| Pawty
    Pawty -->|Nhắn tin ngay| Chat
    Pawty -->|Tiếp tục quẹt / Esc| Discover
    Matches -->|Nhắn tin| Chat
    Matches -->|Hẹn đi chơi| Playdates
    Chat -->|Tạo lịch hẹn| Playdates
    Playdates -->|open match| Chat
```

The sidebar (240 px, `nav-item` with `aria-current="page"`) reaches all five screens in one click.
The PawPal button floats bottom-right on every screen.

## 2. Main journey

```mermaid
journey
    title First session
    section Set up
      Create profile and add pet: 4: User
    section Discover
      Swipe a few cards: 5: User
      It's a Pawty! match: 5: User
    section Talk
      Ask PawPal for an opener: 4: User, PawPal
      Send first message: 4: User
    section Meet
      Ask PawPal for activity ideas: 4: User, PawPal
      Create playdate: 5: User
      Get reminder: 4: User
```

## 3. Onboarding and Profile (`feature/onboarding-profile`)

Shown on first start, and afterwards from **🙂 Hồ sơ**. Two steps on first start; one long form later.

```text
+---------+----------------------------------------------------------+
| Sidebar |  Chào mừng đến PawMatch 🐾              Bước 1/2          |
|         |  Tên hiển thị   [ Lan                    ]               |
|         |  Thành phố      [ Hà Nội                 ]               |
|         |  Giới thiệu     [ ...                    ]  0/300         |
|         |  Sở thích       [đi dạo] [cafe thú cưng] [+ thêm]        |
|         |                                       [ Tiếp tục ]       |
+---------+----------------------------------------------------------+
|         |  Thú cưng của bạn                       Bước 2/2          |
|         |  (ảnh)  Tên [Mochi]  Loài [Chó v]  Giống [Corgi]          |
|         |         Tuổi [2]  Kích cỡ (S)(M)(L)  Năng lượng ●●●○○      |
|         |  [+ Thêm thú cưng]                   [ Bắt đầu quẹt ]    |
+---------+----------------------------------------------------------+
```

- Validation messages appear under each field and are linked with `aria-describedby`.
- Until a profile exists, other screens show "Tạo hồ sơ trước nhé" + a button to Profile (PRD E1).
- **Xoá toàn bộ dữ liệu** sits at the bottom of Profile and needs confirmation.

## 4. Discover (`feature/discover-swipe`)

```text
+---------+----------------------------------------------------------+
| Sidebar |  Khám phá                  Loài [Tất cả v] Thành phố [v]  |
|         |                            Hoạt động [v]                 |
|         |            +----------------------------+                |
|         |            |   pet photo / avatar       |  [Hồ sơ mẫu]   |
|         |            |                            |                |
|         |            |  Minh · Hà Nội   87% hợp    |                |
|         |            |  🐶 Bơ, Poodle, 3 tuổi      |                |
|         |            |  [chạy bộ] [cafe thú cưng]  |                |
|         |            +----------------------------+  380 × 520     |
|         |                  (↶ Hoàn tác) (✕ Bỏ qua) (♥ Thích)        |
+---------+----------------------------------------------------------+
```

- Card shows owner name, city, compatibility badge (secondary colour), each pet (species emoji,
  name, breed, age), interest chips. Shared interests are bold.
- Like = primary button, Pass = `--color-pass`, Undo = ghost. Each icon button has an `aria-label`
  ("Thích", "Bỏ qua", "Hoàn tác").
- Deck order: highest `compatibilityScore()` first; ties by sample ID.

### 4.1 Swipe rules

| Rule | Value |
|---|---|
| Distance that commits | more than 120 px left or right |
| Speed that commits (flick) | more than 0.6 px/ms after at least 24 px |
| Neither | Card springs back; nothing saved |
| Rotation while dragging | up to 15°, in the drag direction ([DESIGN](DESIGN.md) §7) |
| Label on the card | "THÍCH" (right) or "BỎ QUA" (left) fades in |
| `prefers-reduced-motion` | No rotation or fly-out; swipe still works |
| Saved when | The card is released, not at the end of the animation |
| While a request is pending | Further swipes are ignored (prevents double likes, PRD E3) |

### 4.2 It's a Pawty! modal

```text
+--------------------------------------+
|      (my pet)(their pet) overlap     |
|          It's a Pawty! 🎉            |
|   Bạn và Minh đã thích nhau          |
|   [ Nhắn tin ngay ]  <- focused      |
|   Tiếp tục quẹt                      |
+--------------------------------------+
```

`role="dialog"`, `aria-modal="true"`, focus trapped inside, Esc = "Tiếp tục quẹt", focus returns to
the deck when it closes.

### 4.3 Empty states

| State | Text | Button |
|---|---|---|
| No profile | Tạo hồ sơ trước nhé | Đến Hồ sơ |
| Deck finished | Bạn đã xem hết rồi 🐾 | Xem lại người đã bỏ qua |
| Filter empty | Không có ai khớp bộ lọc | Bỏ bộ lọc |

## 5. Matches (`feature/matches-chat`)

```text
+---------+----------------------------------------------------------+
| Sidebar |  Match của bạn (4)                                       |
|         |  +-----------+  +-----------+  +-----------+             |
|         |  | (pet)     |  | (pet)     |  | (pet)     |             |
|         |  | Minh 87%  |  | Hoa 72%   |  | Tú 65%    |             |
|         |  | "Hẹn T7…" |  | Chưa nhắn |  | 📅 12/12  |             |
|         |  | [Nhắn tin]|  | [Nhắn tin]|  | [Nhắn tin]|             |
|         |  | Hẹn · ⋯   |  | Hẹn · ⋯   |  | Hẹn · ⋯   |             |
|         |  +-----------+  +-----------+  +-----------+             |
+---------+----------------------------------------------------------+
```

Newest match first. The `⋯` menu holds **Bỏ match** (confirmation explains that the chat is deleted
and upcoming playdates are cancelled, PRD E11). Empty state: "Chưa có match nào" + **Đi quẹt thôi**.

## 6. Chat (`feature/matches-chat`)

```text
+---------+-------------------+--------------------------------------+
| Sidebar | Hội thoại         |  Minh · Bơ 🐶        [📅 Tạo lịch hẹn] |
|         | > Minh   "Hẹn…"   |                     [Chào bạn!]  me  |
|         |   Hoa    —        |  them [Chào! Bơ thích chạy lắm]      |
|         |   Tú     "Ok"     |                                      |
|         |                   |  [✨ Gợi ý câu mở đầu]                 |
|         |                   |  [ Nhập tin nhắn…        ] [Gửi]     |
+---------+-------------------+--------------------------------------+
```

- Message log has `aria-live="polite"`; my bubbles = `--color-primary-soft`, theirs = surface with border.
- Enter sends, Shift+Enter adds a line. Send is disabled for empty text; counter appears near 1 000 chars.
- **✨ Gợi ý câu mở đầu** (`ai-assistant`) is shown while the chat has no messages from me. It fills the
  input with a suggestion; the user can edit or ignore it (PRD P6).
- Sample profiles reply with a canned line after 1–3 s and show the "Hồ sơ mẫu" chip in the header.

## 7. Playdates (`feature/playdates`)

```text
+---------+----------------------------------------------------------+
| Sidebar |  Hẹn đi chơi                          [+ Tạo lịch hẹn]    |
|         |  Sắp tới                                                  |
|         |   Sat 12/12 08:00 · Minh & Bơ · Đi dạo · Công viên Thống Nhất  [Huỷ] |
|         |  Đã qua                                                    |
|         |   Sun 06/12 · Hoa & Mun · Cafe mèo                          |
|         |   (Đã huỷ) Wed 02/12 · Tú & Lu                             |
+---------+----------------------------------------------------------+

Create form (dialog):
  Với ai        [ Minh v ]          (only my matches)
  Hoạt động     [ Đi dạo         ]  [✨ Gợi ý hoạt động]
  Địa điểm      [ Công viên…     ]  "Nên chọn nơi công cộng nhé"
  Thời gian     [ 12/12/2026 08:00 ]
                [ Huỷ ]  [ Lưu lịch hẹn ]
```

- Opening the form from Chat or Matches preselects that match.
- **✨ Gợi ý hoạt động** (`ai-assistant`) shows 3 options; clicking one fills **Hoạt động**.
- Reminder: OS notification "Sắp đến giờ hẹn với Minh 🐾" 1 hour before, while the app runs. Clicking it
  focuses the window on Playdates. An in-app banner shows too (`playdate:reminder` event).

## 8. PawPal widget (`feature/ai-assistant`)

| Element | Behaviour |
|---|---|
| Button | "🐾 Hỏi PawPal" / "Đóng", bottom-right, `--color-secondary`, `aria-expanded` |
| Panel | 360 px card, `role="dialog"`, `aria-label="Trợ lý PawPal"` |
| Log | Greeting first; bot bubbles `--color-secondary-soft`, user bubbles `--color-primary-soft`; `aria-live="polite"` |
| Input | `aria-label="Câu hỏi cho PawPal"`, Enter sends, disabled while waiting ("Đang nghĩ…") |
| Errors | "Xin lỗi, mình đang gặp lỗi. Thử lại sau nhé." |
| Offline | Same UI; answers come from keyword rules. **Planned:** a small "Chế độ offline" note when `getAppInfo().aiEnabled` is false |
| Memory | Conversation lives in component state only; it is gone after a restart |

The **Implemented** parts are the button, panel, log, input, busy state and error message.

## 9. Keyboard

| Key | Action | Works when |
|---|---|---|
| → | Like | Discover, no dialog open, focus not in a text field |
| ← | Pass | same |
| Ctrl+Z (macOS Cmd+Z) | Undo last swipe | Discover, focus not in a text field |
| Enter | Send message / submit form / press focused button | Chat, forms, dialogs |
| Shift+Enter | New line in a message | Chat input |
| Esc | Close dialog, modal or PawPal panel | Any overlay open |
| Tab, Shift+Tab | Move focus; focus ring uses `--color-focus` | Always |

Rules for developers:

1. **Never steal keys from text fields.** Arrow keys in an input must move the cursor, not swipe.
2. **Focus goes somewhere sensible.** When a dialog opens, focus moves into it; on close it returns to
   the control that opened it.

## 10. Window

| Property | Value |
|---|---|
| Default size | 1200 × 800 |
| Minimum size | 960 × 640 |
| Layout | Sidebar 240 px + content max 960 px, padding 32 px |
| Windows | One |
| Close | Quits on Windows and Linux; on macOS the app stays in the Dock (Electron default, `window-all-closed`) |

No tray icon and no custom application menu in v1.0.

## 11. Accessibility requirements

| Requirement | How to check |
|---|---|
| Text contrast ≥ 4.5:1 (tokens are pre-checked in [DESIGN](DESIGN.md) §2) | Contrast checker on any new colour pair; only use tokens |
| Everything works without a mouse | Whole journey of §2 with keyboard only |
| Focus always visible | Tab through every screen |
| Icon-only buttons have `aria-label` | Testing Library `getByRole('button', { name })` in each feature test |
| Colour is never the only signal | Like/Pass/Match have text or icons too |
| New messages and PawPal replies are announced | `aria-live="polite"` on both logs |
| Reduced motion respected | Turn it on in the OS and swipe |
