# Assistant API (PawPal) & App info

## Tổng quan
Chatbot PawPal (widget nổi trên mọi màn hình) và thông tin ứng dụng.
Nhánh: `feature/ai-assistant`. Types: `src/mocks/assistant/types.ts`. Mock: `src/mocks/assistant/handlers.ts`.
Code thật: `electron/assistant.cjs`, kênh `assistant:ask`, `app:info` trong `electron/main.cjs`.

- Base REST: `/api/v1/assistant`, `/api/v1/app`
- Auth: không cần hồ sơ (dùng được cả khi đang onboarding)

## Giả định
1. Gọi Claude **chỉ ở main process**; key đọc từ `.env` (`ANTHROPIC_API_KEY`). Không có key / lỗi API → trả lời offline theo từ khoá, `source: "offline"`.
2. Renderer giữ lịch sử hội thoại (không lưu xuống đĩa), mỗi lần gửi tối đa 20 tin gần nhất.
3. PawPal không chẩn đoán bệnh, luôn khuyên đi bác sĩ thú y (system prompt trong `assistant.cjs`).
4. Hợp đồng v1 đã được triển khai: `electron/assistant.cjs` (`handleAsk`, `appInfo`), `electron/main.cjs`, `src/lib/api.ts`
   và `AssistantWidget` dùng `{ messages }` → `{ ok, data | error }`. Giới hạn 10 câu hỏi / phút tính ở main process.

## Data model

| Type | Field | Kiểu | Ràng buộc |
|---|---|---|---|
| AssistantMessage | `role` | `user` \| `assistant` | |
| | `content` | string | 1–2000 |
| AssistantReply | `reply` | string | |
| | `source` | `claude` \| `offline` | |
| AppInfo | `version` | string | semver |
| | `aiEnabled` | boolean | có `ANTHROPIC_API_KEY` |
| | `platform` | `win32` `darwin` `linux` `web` | `web` khi chạy `npm run dev:web` |

## Endpoints

### POST /assistant/messages — Hỏi PawPal
- Bridge: `askAssistant({ messages })` · IPC: `assistant:ask`
- Request body:
```json
{
  "messages": [
    { "role": "user", "content": "Lần đầu gặp người match thì nên hẹn ở đâu cho an toàn?" }
  ]
}
```
- Response 200:
```json
{
  "ok": true,
  "data": {
    "reply": "Mẹo an toàn: gặp ở nơi công cộng, báo người thân, kiểm tra sổ tiêm phòng của các bé trước khi cho chơi chung.",
    "source": "offline"
  }
}
```
- Errors:
  - `422 VALIDATION_ERROR` – `messages: required` (rỗng), `messages: too_many` (> 20), `messages[0].content: too_long`, tin cuối không phải `user` → `messages[n].role: invalid_value`
  - `429 RATE_LIMITED` – > 10 câu hỏi / phút

### GET /app/info — Thông tin ứng dụng
- Bridge: `getAppInfo()` · IPC: `app:info`
- Response 200:
```json
{ "ok": true, "data": { "version": "1.0.0", "aiEnabled": true, "platform": "win32" } }
```
- Errors: không có (ngoài `FORBIDDEN`).

## Changelog
| Ngày | Thay đổi |
|---|---|
| 2026-12-10 | v1 – bọc `assistant:ask` và `app:info` trong envelope `{ ok, data }`; `askAssistant` nhận `{ messages }`; thêm `platform` |
| 2026-12-10 | Triển khai v1 ở Electron + widget; thêm `RATE_LIMITED`; model đọc từ `PAWMATCH_AI_MODEL` lúc gọi |
