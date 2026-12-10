# Playdates API

## Tổng quan
Tạo, sửa, huỷ và xem lịch hẹn đi chơi cùng thú cưng; nhắc lịch; gợi ý hoạt động. Phục vụ màn **Hẹn đi chơi**
và nút "Tạo lịch hẹn" ở Match / Chat. Nhánh: `feature/playdates`.
Types: `src/mocks/playdates/types.ts`. Mock: `src/mocks/playdates/handlers.ts`.

- Base REST: `/api/v1/playdates`
- Auth: người dùng đã onboarding, chỉ với match của mình

## Giả định
1. v1 không có bước "mời – chấp nhận": lịch tạo xong là `scheduled` cho cả hai (đã thống nhất qua chat). Có thể thêm `proposed` ở v2.
2. Trạng thái: `scheduled` → `cancelled` (khi huỷ) hoặc tự thành `completed` khi đã qua giờ kết thúc (`startsAt + durationMinutes`).
3. Không cho 2 lịch `scheduled` trùng giờ (với bất kỳ match nào) → `PLAYDATE_CONFLICT`.
4. `startsAt` phải ở tương lai và không quá 180 ngày.
5. Nhắc lịch: main process đặt hẹn giờ, đến `startsAt − reminderMinutesBefore` bắn `Notification` của hệ điều hành và sự kiện `playdate:reminder`.
   Giá trị cho phép: `0, 15, 30, 60, 120, 1440` phút hoặc `null` (không nhắc).
6. Địa điểm nhập tay (tên + địa chỉ), chưa tích hợp bản đồ. PawPal nhắc ưu tiên nơi công cộng.

## Data model

### Playdate
| Field | Kiểu | Ràng buộc | Ví dụ |
|---|---|---|---|
| `id` | string | `pd_…` | `"pd_quan001"` |
| `matchId` | string | | `"mat_quan02"` |
| `partner` | `{ id, displayName, avatarUrl }` | | |
| `createdBy` | string | id chủ nuôi tạo lịch | `"own_me0001"` |
| `activity` | enum | `walk` `park` `cafe` `run` `training` `home` `other` | `"run"` |
| `place.name` | string | 2–100 | `"Công viên Thống Nhất (cổng Trần Nhân Tông)"` |
| `place.address` | string \| null | ≤ 200 | `"354A Lê Duẩn, Đống Đa, Hà Nội"` |
| `startsAt` | ISO | tương lai, ≤ 180 ngày | `"2026-12-11T23:00:00.000Z"` (6:00 sáng 12/12 giờ VN) |
| `durationMinutes` | int | 15–480 | `90` |
| `note` | string \| null | ≤ 500 | `"Mang nước cho 2 bé, chạy 3km rồi nghỉ."` |
| `reminderMinutesBefore` | int \| null | xem giả định 5 | `60` |
| `status` | enum | `scheduled` `completed` `cancelled` | `"scheduled"` |
| `cancelReason` | string \| null | ≤ 200 | `null` |
| `createdAt`, `updatedAt` | ISO | | |

Nhãn tiếng Việt cho `activity`: walk = Đi dạo, park = Công viên / picnic, cafe = Cafe thú cưng, run = Chạy bộ,
training = Lớp huấn luyện, home = Gặp tại nhà, other = Khác.

## Endpoints

### GET /playdates — Danh sách lịch hẹn
- Bridge: `listPlaydates(query?)` · IPC: `playdate:list`
- Query params:

| Tên | Kiểu | Mặc định | Ghi chú |
|---|---|---|---|
| `scope` | `upcoming` \| `past` \| `all` | `upcoming` | upcoming: `scheduled`, sớm nhất trước · past: `completed` + `cancelled`, gần nhất trước |
| `matchId` | string | – | Lọc theo 1 match (dùng ở màn Chat) |
| `page` | int | 1 | |
| `pageSize` | int | 20 | 1–50 |

- Response 200:
```json
{
  "ok": true,
  "data": [
    {
      "id": "pd_quan001",
      "matchId": "mat_quan02",
      "partner": { "id": "own_quan02", "displayName": "Trần Minh Quân", "avatarUrl": "media://photos/own_quan02.webp" },
      "createdBy": "own_me0001",
      "activity": "run",
      "place": { "name": "Công viên Thống Nhất (cổng Trần Nhân Tông)", "address": "354A Lê Duẩn, Đống Đa, Hà Nội" },
      "startsAt": "2026-12-11T23:00:00.000Z",
      "durationMinutes": 90,
      "note": "Mang nước cho 2 bé, chạy 3km rồi nghỉ.",
      "reminderMinutesBefore": 60,
      "status": "scheduled",
      "cancelReason": null,
      "createdAt": "2026-12-09T15:06:00.000Z",
      "updatedAt": "2026-12-09T15:06:00.000Z"
    },
    {
      "id": "pd_lan002",
      "matchId": "mat_lan01",
      "partner": { "id": "own_lan01", "displayName": "Nguyễn Thu Lan", "avatarUrl": "media://photos/own_lan01.webp" },
      "createdBy": "own_lan01",
      "activity": "cafe",
      "place": { "name": "Paw Cafe Trúc Bạch", "address": "15 Trúc Bạch, Ba Đình, Hà Nội" },
      "startsAt": "2026-12-15T02:30:00.000Z",
      "durationMinutes": 120,
      "note": null,
      "reminderMinutesBefore": 1440,
      "status": "scheduled",
      "cancelReason": null,
      "createdAt": "2026-12-09T14:52:00.000Z",
      "updatedAt": "2026-12-09T14:52:00.000Z"
    }
  ],
  "meta": { "page": 1, "pageSize": 20, "total": 2 }
}
```
- Errors: `403 PROFILE_REQUIRED`, `422 VALIDATION_ERROR` (`scope`, `matchId`, phân trang)

### GET /playdates/:playdateId — Chi tiết
- Bridge: `getPlaydate(playdateId)` · IPC: `playdate:get`
- Response 200: một `Playdate`.
- Errors: `404 NOT_FOUND` – *"Không tìm thấy lịch hẹn này."*

### POST /playdates — Tạo lịch hẹn
- Bridge: `createPlaydate(input)` · IPC: `playdate:create`
- Request body:
```json
{
  "matchId": "mat_mai11",
  "activity": "walk",
  "place": { "name": "Công viên Nghĩa Đô", "address": "Hoàng Quốc Việt, Cầu Giấy, Hà Nội" },
  "startsAt": "2026-12-13T09:00:00.000Z",
  "durationMinutes": 60,
  "note": "Gấu to nhưng hiền, Mochi cứ yên tâm.",
  "reminderMinutesBefore": 60
}
```
- Response 201: `Playdate` mới với `status: "scheduled"`, `createdBy: "own_me0001"`.
- Errors:
  - `404 NOT_FOUND` – match không tồn tại
  - `409 PLAYDATE_CONFLICT` – *"Bạn đã có lịch với Trần Minh Quân lúc 06:00 12/12. Hãy chọn giờ khác."*, `details: [{ "field": "startsAt", "issue": "invalid_value" }]`
  - `422 VALIDATION_ERROR` – ví dụ `{ "field": "startsAt", "issue": "in_past" }`, `{ "field": "place.name", "issue": "required" }`, `{ "field": "durationMinutes", "issue": "out_of_range" }`

### PATCH /playdates/:playdateId — Sửa lịch hẹn
- Bridge: `updatePlaydate(playdateId, input)` · IPC: `playdate:update`
- Request body: mọi field của tạo mới trừ `matchId`, đều tuỳ chọn.
```json
{ "startsAt": "2026-12-12T00:00:00.000Z", "reminderMinutesBefore": 120 }
```
- Response 200: `Playdate` sau khi sửa.
- Errors: `404 NOT_FOUND`, `409 CONFLICT` (lịch đã qua / đã huỷ), `409 PLAYDATE_CONFLICT`, `422 VALIDATION_ERROR`

### POST /playdates/:playdateId/cancel — Huỷ lịch hẹn
- Bridge: `cancelPlaydate(playdateId, { reason? })` · IPC: `playdate:cancel`
- Request body:
```json
{ "reason": "Rocky bị đau bụng, hẹn lại tuần sau nhé." }
```
- Response 200: `Playdate` với `status: "cancelled"`, `cancelReason` đã lưu. Main huỷ hẹn giờ nhắc.
- Errors: `404 NOT_FOUND`, `409 CONFLICT` – *"Lịch hẹn đã diễn ra hoặc đã huỷ trước đó."*, `422 VALIDATION_ERROR` (`reason: too_long`)

### POST /playdates/suggestions — Gợi ý hoạt động
- Bridge: `suggestActivities(matchId)` · IPC: `playdate:suggest`
- Request body (REST): `{ "matchId": "mat_quan02" }`
- Response 200:
```json
{
  "ok": true,
  "data": {
    "suggestions": [
      { "activity": "run", "title": "Chạy bộ sáng sớm", "reason": "Cả hai bé đều nhiều năng lượng." },
      { "activity": "park", "title": "Picnic ở công viên", "reason": "Không gian rộng, thú nhỏ có chỗ trú khi sợ." },
      { "activity": "training", "title": "Lớp huấn luyện nhóm", "reason": "Bé học cách giao tiếp với bạn mới dưới sự hướng dẫn." }
    ],
    "source": "offline"
  }
}
```
  Luôn 3 gợi ý; dựa trên loài + năng lượng thú cưng 2 bên. Chọn 1 gợi ý → điền sẵn `activity` vào form tạo lịch.
- Errors: `404 NOT_FOUND`, `429 RATE_LIMITED`

## Changelog
| Ngày | Thay đổi |
|---|---|
| 2026-12-10 | v1 |
