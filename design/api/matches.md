# Matches API

## Tổng quan
Danh sách những người đã match, tìm kiếm, xem chi tiết và bỏ match. Phục vụ màn **Match**.
Nhánh: `feature/matches-chat`. Types: `src/mocks/matches/types.ts`. Mock: `src/mocks/matches/handlers.ts`.

- Base REST: `/api/v1/matches`
- Auth: người dùng đã onboarding

## Giả định
1. 1 match = 1 cuộc trò chuyện. Tin nhắn nằm dưới `/matches/:matchId/messages` ([chat](chat.md)).
2. `score` tính lại mỗi lần đọc, nên thay đổi khi một bên sửa hồ sơ.
3. **Bỏ match** xoá match, toàn bộ tin nhắn và lịch hẹn của match; lượt quẹt được giữ để người đó không xuất hiện lại trong Discover.
   Không có undo cho bỏ match → UI phải hỏi xác nhận trong trang.
4. Tìm kiếm khớp tên chủ nuôi hoặc tên thú cưng, không phân biệt hoa thường và dấu (`"bo"` khớp "Bơ").

## Data model

### Match
| Field | Kiểu | Ghi chú |
|---|---|---|
| `id` | string | `mat_…` |
| `profile` | PublicProfile | Người đã match |
| `score` | int 0–100 | |
| `createdAt` | ISO | Thời điểm match |
| `lastMessage` | `{ text, senderId, createdAt }` \| null | null = chưa nhắn → UI hiện "Gửi lời chào đầu tiên" |
| `unreadCount` | int ≥ 0 | Tin của đối phương chưa đọc |
| `nextPlaydate` | `{ id, startsAt }` \| null | Lịch `scheduled` sớm nhất trong tương lai |

## Endpoints

### GET /matches — Danh sách match
- Bridge: `listMatches(query?)` · IPC: `match:list`
- Query params:

| Tên | Kiểu | Mặc định | Ràng buộc |
|---|---|---|---|
| `query` | string | – | ≤ 50 |
| `sort` | `recent` \| `score` | `recent` | `recent`: hoạt động gần nhất (tin nhắn cuối hoặc lúc match) trước |
| `page` | int | 1 | ≥ 1 |
| `pageSize` | int | 20 | 1–50 |

- Response 200:
```json
{
  "ok": true,
  "data": [
    {
      "id": "mat_quan02",
      "profile": {
        "id": "own_quan02", "displayName": "Trần Minh Quân", "avatarUrl": "media://photos/own_quan02.webp",
        "city": "Hà Nội", "district": "Tây Hồ",
        "bio": "Chạy bộ quanh Hồ Tây 6h sáng cùng Rocky. Cần đồng đội có cún khoẻ.",
        "interests": ["chạy bộ", "bơi", "đi dạo"],
        "pets": [
          {
            "id": "pet_rocky2", "ownerId": "own_quan02", "name": "Rocky", "species": "dog", "breed": "Golden Retriever",
            "ageMonths": 40, "sex": "male", "size": "L", "energy": 5, "vaccinated": true, "neutered": false,
            "temperament": ["năng động", "thích nước"], "bio": null,
            "photos": ["media://photos/pet_rocky2-1.webp", "media://photos/pet_rocky2-2.webp"],
            "createdAt": "2026-09-14T03:20:00.000Z", "updatedAt": "2026-11-02T12:45:00.000Z"
          }
        ],
        "lastActiveAt": "2026-12-09T08:15:00.000Z"
      },
      "score": 76,
      "createdAt": "2026-12-01T00:10:00.000Z",
      "lastMessage": { "text": "Chốt! Mình đặt lịch trong app rồi.", "senderId": "own_me0001", "createdAt": "2026-12-09T15:05:00.000Z" },
      "unreadCount": 0,
      "nextPlaydate": { "id": "pd_quan001", "startsAt": "2026-12-11T23:00:00.000Z" }
    },
    {
      "id": "mat_lan01",
      "profile": { "id": "own_lan01", "displayName": "Nguyễn Thu Lan", "...": "PublicProfile đầy đủ" },
      "score": 85,
      "createdAt": "2026-11-20T14:05:00.000Z",
      "lastMessage": { "text": "Tuần sau Bơ khoẻ rồi, mình đặt lịch lại ở Paw Cafe nha?", "senderId": "own_lan01", "createdAt": "2026-12-09T14:50:00.000Z" },
      "unreadCount": 2,
      "nextPlaydate": { "id": "pd_lan002", "startsAt": "2026-12-15T02:30:00.000Z" }
    }
  ],
  "meta": { "page": 1, "pageSize": 20, "total": 4 }
}
```
- Errors: `403 PROFILE_REQUIRED`, `422 VALIDATION_ERROR` (`sort`, `page`, `pageSize`)

### GET /matches/:matchId — Chi tiết match
- Bridge: `getMatch(matchId)` · IPC: `match:get`
- Response 200: một `Match` như trên.
- Errors: `404 NOT_FOUND` – *"Không tìm thấy match này. Có thể hai bạn đã bỏ match."*

### DELETE /matches/:matchId — Bỏ match
- Bridge: `unmatch(matchId)` · IPC: `match:unmatch`
- Response 200:
```json
{ "ok": true, "data": { "matchId": "mat_quan02", "cancelledPlaydateIds": ["pd_quan001"] } }
```
  Renderer huỷ nhắc lịch của các id trong `cancelledPlaydateIds` và xoá match khỏi danh sách.
- Errors: `404 NOT_FOUND`, `403 PROFILE_REQUIRED`

## Changelog
| Ngày | Thay đổi |
|---|---|
| 2026-12-10 | v1 |
