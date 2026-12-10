# Chat API

## Tổng quan
Nhắn tin giữa hai người đã match, trạng thái đã đọc, và gợi ý câu mở đầu bằng AI. Phục vụ màn **Tin nhắn**.
Nhánh: `feature/matches-chat` (gợi ý AI phối hợp `feature/ai-assistant`). Types: `src/mocks/chat/types.ts`. Mock: `src/mocks/chat/handlers.ts`.

- Base REST: `/api/v1/matches/:matchId/messages`
- Auth: người dùng đã onboarding, chỉ trong match của mình

## Giả định
1. Chỉ có tin văn bản (≤ 1000 ký tự, có emoji). Ảnh / sticker để sau.
2. **Chống gửi trùng**: client sinh `clientId` (UUID) cho mỗi tin. Gửi lại cùng `clientId` (do mạng chậm, bấm đúp) → trả về tin cũ, không tạo bản sao.
3. Phân trang bằng cursor: trang đầu là các tin **mới nhất**; trong mỗi trang tin xếp **cũ → mới** để render thẳng. Cuộn lên → gửi `before = meta.nextCursor`.
4. Tin đến được đẩy qua sự kiện `chat:message`. v1 local: đối phương "trả lời" giả sau ~1,5 giây (mock, tắt bằng `configureMocks({ autoReply: false })`).
5. Gợi ý câu mở đầu gọi Claude **ở main process** (API key không vào renderer). Không có key / lỗi mạng → trả câu offline với `source: "offline"`.

## Data model

### Message
| Field | Kiểu | Ràng buộc | Ví dụ |
|---|---|---|---|
| `id` | string | `msg_…` | `"msg_lan006"` |
| `matchId` | string | | `"mat_lan01"` |
| `senderId` | string | id chủ nuôi | `"own_lan01"` |
| `text` | string | 1–1000 sau trim | `"Tuần sau Bơ khoẻ rồi, mình đặt lịch lại ở Paw Cafe nha?"` |
| `createdAt` | ISO | | `"2026-12-09T14:50:00.000Z"` |
| `readAt` | ISO \| null | null = người nhận chưa đọc | `null` |
| `clientId` | string \| null | 8–64; null với tin đến | `"0b6f3c3e-8d0a-4c0e-9a51-2f1f7c4d9e10"` |

## Endpoints

### GET /matches/:matchId/messages — Lịch sử tin nhắn
- Bridge: `listMessages(matchId, { before?, limit? })` · IPC: `chat:list`
- Query params:

| Tên | Kiểu | Mặc định | Ràng buộc |
|---|---|---|---|
| `before` | string | – | `meta.nextCursor` của trang trước |
| `limit` | int | 30 | 1–100 |

- Response 200 (`limit=4`):
```json
{
  "ok": true,
  "data": [
    { "id": "msg_lan003", "matchId": "mat_lan01", "senderId": "own_lan01", "text": "Mình hay đi quanh hồ Ba Mẫu buổi tối, cuối tuần thì ra Paw Cafe Trúc Bạch.", "createdAt": "2026-11-21T13:31:00.000Z", "readAt": "2026-11-21T13:36:00.000Z", "clientId": null },
    { "id": "msg_lan004", "matchId": "mat_lan01", "senderId": "own_me0001", "text": "Hay thế, cuối tuần này mình rủ Mochi đi cùng được không?", "createdAt": "2026-12-06T14:00:00.000Z", "readAt": "2026-12-06T14:05:00.000Z", "clientId": "cli-lan004-seed" },
    { "id": "msg_lan005", "matchId": "mat_lan01", "senderId": "own_lan01", "text": "Tiếc quá, Bơ đang bị đau chân nên mình phải huỷ hẹn hôm trước 😢", "createdAt": "2026-12-08T12:40:00.000Z", "readAt": null, "clientId": null },
    { "id": "msg_lan006", "matchId": "mat_lan01", "senderId": "own_lan01", "text": "Tuần sau Bơ khoẻ rồi, mình đặt lịch lại ở Paw Cafe nha?", "createdAt": "2026-12-09T14:50:00.000Z", "readAt": null, "clientId": null }
  ],
  "meta": { "nextCursor": "msg_lan003", "total": 6 }
}
```
- Errors: `404 NOT_FOUND` (match không tồn tại / đã bỏ), `400 BAD_REQUEST` (cursor không thuộc cuộc trò chuyện), `422 VALIDATION_ERROR` (`limit`)

### POST /matches/:matchId/messages — Gửi tin
- Bridge: `sendMessage(matchId, { text, clientId })` · IPC: `chat:send`
- Request body:
```json
{ "text": "Ok bạn, thứ Bảy 9h30 ở Paw Cafe nhé! 🐶", "clientId": "0b6f3c3e-8d0a-4c0e-9a51-2f1f7c4d9e10" }
```
- Response 201 (hoặc 200 nếu `clientId` đã gửi trước đó):
```json
{
  "ok": true,
  "data": {
    "id": "msg_a41c9e07b2d3", "matchId": "mat_lan01", "senderId": "own_me0001",
    "text": "Ok bạn, thứ Bảy 9h30 ở Paw Cafe nhé! 🐶",
    "createdAt": "2026-12-10T03:02:41.118Z", "readAt": null,
    "clientId": "0b6f3c3e-8d0a-4c0e-9a51-2f1f7c4d9e10"
  }
}
```
- UI: hiển thị tin ngay (optimistic) với `clientId`, thay bằng tin thật khi có response; lỗi → nút "Gửi lại" dùng **cùng** `clientId`.
- Errors: `404 NOT_FOUND`, `422 VALIDATION_ERROR` (`text: required | too_long`, `clientId: too_short`)

### POST /matches/:matchId/messages/read — Đánh dấu đã đọc
- Bridge: `markRead(matchId, { upToMessageId? })` · IPC: `chat:markRead`
- Request body (bỏ trống = đọc hết):
```json
{ "upToMessageId": "msg_lan006" }
```
- Response 200:
```json
{ "ok": true, "data": { "matchId": "mat_lan01", "unreadCount": 0 } }
```
- Errors: `404 NOT_FOUND`, `422 VALIDATION_ERROR` (`upToMessageId: invalid_value`)

### POST /matches/:matchId/openers — Gợi ý câu mở đầu (AI)
- Bridge: `suggestOpeners(matchId)` · IPC: `chat:openers`
- Request: không có body. Main dựng prompt từ hồ sơ 2 bên (tên, thú cưng, sở thích chung) – không gửi lịch sử tin nhắn.
- Response 200:
```json
{
  "ok": true,
  "data": {
    "suggestions": [
      "Chào Phan Ngọc Mai! Gấu nhìn đáng yêu quá, bé được mấy tuổi rồi?",
      "Mình thấy bạn cũng thích đi dạo, cuối tuần này bạn có định đi không?",
      "Bé nhà bạn có thân thiện với thú cưng khác không? Mình muốn rủ hai bé gặp nhau một buổi."
    ],
    "source": "offline"
  }
}
```
  Luôn đúng 3 câu, mỗi câu ≤ 160 ký tự. `source: "claude"` khi có AI.
- Errors: `404 NOT_FOUND`, `429 RATE_LIMITED`

## Changelog
| Ngày | Thay đổi |
|---|---|
| 2026-12-10 | v1 |
