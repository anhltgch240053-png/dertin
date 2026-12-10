# PawMatch API v1 – quy ước chung

> Hợp đồng giữa renderer (React) và main process (Electron), đồng thời là bản thiết kế REST cho backend sau này.
> Types: `src/mocks/**/types.ts` · Interface đầy đủ: `src/lib/contract.ts` (`PawMatchApiV1`) · Renderer dùng: `import { api } from '@/lib/api'` · Mock: `import { mockApi } from '@/mocks'`.

## 1. Tóm tắt sản phẩm

PawMatch là desktop app kiểu Tinder cho **người nuôi thú cưng**: quẹt để tìm người nuôi cùng loài / cùng sở thích,
match, nhắn tin và hẹn nhau đi chơi cùng thú cưng (playdate). Chatbot AI **PawPal** hỗ trợ.

**Vai trò người dùng**

| Vai trò | Mô tả | Quyền |
|---|---|---|
| Khách (chưa onboarding) | Mở app lần đầu, chưa có hồ sơ | Chỉ `getMe`, `createMe`, `askAssistant`, `getAppInfo` |
| Chủ nuôi (người dùng chính) | Đã có hồ sơ + ít nhất 1 thú cưng | Toàn bộ API, chỉ trên dữ liệu của mình |
| Chủ nuôi khác | Xuất hiện ở Discover / Match / Chat | Không gọi API trên máy này; chỉ là dữ liệu |

**Chức năng cốt lõi → màn hình**

| # | Chức năng | Màn hình (`Route`) | Module API |
|---|---|---|---|
| F1 | Onboarding, hồ sơ chủ nuôi + nhiều thú cưng, ảnh | Onboarding, Hồ sơ (`profile`) | [profile](profile.md) |
| F2 | Quẹt Like/Pass, Undo, bộ lọc, điểm hợp, modal "It's a Pawty!" | Khám phá (`discover`) | [discover](discover.md) |
| F3 | Danh sách match, tìm kiếm, bỏ match | Match (`matches`) | [matches](matches.md) |
| F4 | Nhắn tin, đã đọc, gợi ý câu mở đầu AI | Tin nhắn (`chat`) | [chat](chat.md) |
| F5 | Tạo / sửa / huỷ lịch hẹn, nhắc lịch, gợi ý hoạt động | Hẹn đi chơi (`playdates`) | [playdates](playdates.md) |
| F6 | Chatbot PawPal, thông tin app | Widget nổi (mọi màn hình) | [assistant](assistant.md) |

## 2. Kênh truyền

| | Desktop v1 (hiện tại) | Backend REST (tương lai) |
|---|---|---|
| Gọi | `window.pawmatch.<method>(...)` → `ipcRenderer.invoke('<kênh>')` | `https://<host>/api/v1/...` |
| Auth | Một người dùng trên máy. Main kiểm tra `event.senderFrame.url` là trang của app, sai → `FORBIDDEN` | `Authorization: Bearer <JWT>`, sai/thiếu → `401 UNAUTHORIZED` |
| Lưu trữ | `userData/` do main process quản lý | Database server |
| Sự kiện | Kênh `app:event` (main → renderer) | WebSocket / SSE cùng payload |

Bảng ánh xạ method ↔ kênh IPC ↔ route REST: hằng `CHANNELS` trong `src/lib/contract.ts`.
Thêm kênh mới phải sửa cả `electron/main.cjs` và `electron/preload.cjs` (CLAUDE.md, luật 1).

**Renderer luôn gọi qua `api` (`src/lib/api.ts`), không gọi thẳng `window.pawmatch`.** `api` = method nào preload đã expose
thì dùng bản thật, method còn lại tự rơi về mock in-memory. Nhờ vậy UI làm được ngay, và khi main process triển khai
một kênh thì UI không phải sửa gì. Hiện đã triển khai thật: `askAssistant`, `getAppInfo`.

## 3. Định dạng dữ liệu

| Quy ước | Giá trị |
|---|---|
| Casing | `camelCase` cho mọi field JSON |
| Thời gian | ISO 8601 UTC, ví dụ `"2026-12-12T23:00:00.000Z"`. UI hiển thị theo `Asia/Ho_Chi_Minh` |
| Id | `<tiền tố>_<a-z0-9>{3,24}`: `own_` chủ nuôi, `pet_`, `swp_`, `mat_`, `msg_`, `pd_` |
| Text | Đã `trim()`; chuỗi rỗng ở field tuỳ chọn được lưu thành `null` |
| Field tuỳ chọn | Luôn có mặt trong response, giá trị `null` – không bỏ field |
| Ảnh | `media://photos/<file>.webp` (custom protocol do main phục vụ). Không có ảnh → UI vẽ icon theo loài |

## 4. Response

Mọi method trả về Promise, **không bao giờ reject**. Luôn kiểm tra `ok` trước.

```json
{ "ok": true, "data": { "id": "mat_lan01", "score": 85 } }
```

Danh sách phân trang theo trang (`ApiPage`) – dùng cho Match, Playdate:

```json
{ "ok": true, "data": [ { "id": "pd_quan001" } ], "meta": { "page": 1, "pageSize": 20, "total": 2 } }
```

Danh sách theo cursor (`ApiCursorPage`) – dùng cho Discover, Chat:

```json
{ "ok": true, "data": [ { "id": "msg_lan003" } ], "meta": { "nextCursor": "msg_lan003", "total": 6 } }
```

Lỗi:

```json
{
  "ok": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Dữ liệu chưa hợp lệ, vui lòng kiểm tra lại.",
    "details": [
      { "field": "displayName", "issue": "too_short" },
      { "field": "firstPet.ageMonths", "issue": "out_of_range" }
    ]
  }
}
```

REST: bỏ `ok`, lỗi trả HTTP status theo bảng dưới, body `{ "error": { ... } }`; thành công `{ "data": ..., "meta"?: ... }`.

## 5. Mã lỗi

| HTTP | `code` | Khi nào | UI nên làm |
|---|---|---|---|
| 400 | `BAD_REQUEST` | Cursor hỏng, tham số sai cú pháp | Tải lại từ đầu |
| 401 | `UNAUTHORIZED` | (Chỉ REST) thiếu / hết hạn token | Về màn đăng nhập |
| 403 | `FORBIDDEN` | IPC từ trang lạ | Không hiển thị gì, ghi log |
| 403 | `PROFILE_REQUIRED` | Chưa onboarding mà gọi tính năng cần hồ sơ | Chuyển tới Onboarding |
| 404 | `NOT_FOUND` | Id không tồn tại hoặc không thuộc về mình | Tải lại danh sách |
| 409 | `CONFLICT` | Trạng thái không cho phép (tạo hồ sơ lần 2, sửa lịch đã qua…) | Hiện `message` |
| 409 | `ALREADY_SWIPED` | Quẹt 1 hồ sơ 2 lần (bấm phím đúp) | Bỏ qua, tải lại deck |
| 409 | `NOTHING_TO_UNDO` | Undo khi chưa quẹt | Toast ngắn |
| 409 | `UNDO_NOT_ALLOWED` | Undo lượt like đã thành match có tin nhắn / lịch hẹn | Hiện `message`, gợi ý "Bỏ match" |
| 409 | `LAST_PET` | Xoá thú cưng duy nhất | Hiện `message` |
| 409 | `PLAYDATE_CONFLICT` | Lịch hẹn trùng giờ lịch khác | Đánh dấu field `startsAt` |
| 422 | `VALIDATION_ERROR` | Dữ liệu sai; `details` liệt kê từng field | Hiện lỗi ngay dưới field |
| 429 | `RATE_LIMITED` | Gọi AI quá nhiều (≥ 10 lần/phút) | Thử lại sau |
| 500 | `STORAGE_ERROR` | Ghi file / DB thất bại | "Chưa lưu được, thử lại", giữ nguyên dữ liệu đang nhập |
| 500 | `INTERNAL_ERROR` | Lỗi không lường trước | Thông báo chung |

`details[].issue`: `required`, `too_short`, `too_long`, `too_many`, `invalid_format`, `invalid_value`, `out_of_range`, `in_past`.

## 6. Sự kiện (main → renderer)

```ts
const off = window.pawmatch.onEvent((e) => { if (e.type === 'chat:message') ... });
off(); // huỷ khi unmount
```

| `type` | Payload | Khi nào |
|---|---|---|
| `match:new` | `{ match: Match }` | Lượt like tạo match (cũng có trong response `swipe`) |
| `chat:message` | `{ message: Message }` | Có tin nhắn đến |
| `playdate:reminder` | `{ playdate: Playdate }` | Đến giờ nhắc (`startsAt - reminderMinutesBefore`); main đồng thời bắn `Notification` hệ điều hành |

## 7. Danh sách endpoint

| Method bridge | Kênh IPC | REST | Tài liệu |
|---|---|---|---|
| `getMe` | `profile:get` | `GET /me` | [profile](profile.md) |
| `createMe` | `profile:create` | `POST /me` | |
| `updateMe` | `profile:update` | `PATCH /me` | |
| `createPet` | `pet:create` | `POST /me/pets` | |
| `updatePet` | `pet:update` | `PATCH /me/pets/:petId` | |
| `deletePet` | `pet:delete` | `DELETE /me/pets/:petId` | |
| `addPetPhoto` | `pet:addPhoto` | `POST /me/pets/:petId/photos` | |
| `getDeck` | `discover:deck` | `GET /discover/candidates` | [discover](discover.md) |
| `getFilters` | `discover:getFilters` | `GET /discover/filters` | |
| `setFilters` | `discover:setFilters` | `PUT /discover/filters` | |
| `swipe` | `discover:swipe` | `POST /discover/swipes` | |
| `undoSwipe` | `discover:undo` | `POST /discover/swipes/undo` | |
| `listMatches` | `match:list` | `GET /matches` | [matches](matches.md) |
| `getMatch` | `match:get` | `GET /matches/:matchId` | |
| `unmatch` | `match:unmatch` | `DELETE /matches/:matchId` | |
| `listMessages` | `chat:list` | `GET /matches/:matchId/messages` | [chat](chat.md) |
| `sendMessage` | `chat:send` | `POST /matches/:matchId/messages` | |
| `markRead` | `chat:markRead` | `POST /matches/:matchId/messages/read` | |
| `suggestOpeners` | `chat:openers` | `POST /matches/:matchId/openers` | |
| `listPlaydates` | `playdate:list` | `GET /playdates` | [playdates](playdates.md) |
| `getPlaydate` | `playdate:get` | `GET /playdates/:playdateId` | |
| `createPlaydate` | `playdate:create` | `POST /playdates` | |
| `updatePlaydate` | `playdate:update` | `PATCH /playdates/:playdateId` | |
| `cancelPlaydate` | `playdate:cancel` | `POST /playdates/:playdateId/cancel` | |
| `suggestActivities` | `playdate:suggest` | `POST /playdates/suggestions` | |
| `askAssistant` | `assistant:ask` | `POST /assistant/messages` | [assistant](assistant.md) |
| `getAppInfo` | `app:info` | `GET /app/info` | |

REST path đều có tiền tố `/api/v1`.

## 8. Giả định chung

1. Tài liệu trong `docs/PRD.md`, `DATA_SCHEMA.md`, `USER_FLOWS.md`, `ARCHITECTURE.md`, `ROADMAP.md` đang mô tả một sản phẩm khác
   (**Pawmise** – nhận nuôi thú ảo). API này bám theo **PawMatch** như trong `CLAUDE.md`, `README.md`, `docs/TEAM.md` và code `src/`.
2. v1 chạy local, chưa có server: "chủ nuôi khác" là dữ liệu mẫu; việc họ like mình, trả lời tin nhắn được mô phỏng.
3. Envelope `{ ok, data | error }` thay cho exception vì Electron làm mất chi tiết lỗi khi throw qua IPC.
4. Không thêm Zod (CLAUDE.md luật 7): kiểm tra dữ liệu viết tay trong `src/mocks/common/helpers.ts` (`Validator`).
   Main process nên tái dùng đúng các giới hạn trong `LIMITS`, `MESSAGE_LIMITS`, `PLAYDATE_LIMITS`.

## Changelog

| Ngày | Thay đổi |
|---|---|
| 2026-12-10 | v1 – bản thiết kế đầu tiên cho 6 module, 27 method, 3 sự kiện |
