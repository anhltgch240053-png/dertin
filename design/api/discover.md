# Discover API

## Tổng quan
Deck quẹt Like/Pass, Undo, bộ lọc và điểm hợp nhau. Phục vụ màn **Khám phá** và modal **"It's a Pawty!"**.
Nhánh: `feature/discover-swipe`. Types: `src/mocks/discover/types.ts`. Mock: `src/mocks/discover/handlers.ts`.

- Base REST: `/api/v1/discover`
- Auth: người dùng đã onboarding (chưa → `403 PROFILE_REQUIRED`)

## Giả định
1. Điểm hợp nhau dùng đúng `compatibilityScore` trong `src/lib/matching.ts`: +50 cùng loài, +30 × Jaccard sở thích, +20 cùng thành phố.
   `breakdown` giải thích điểm để UI hiển thị chip "Cùng nuôi chó", "Cùng thích đi dạo".
2. Deck sắp xếp: điểm giảm dần, sau đó người hoạt động gần nhất trước. Không hiện người đã quẹt (kể cả pass) hoặc đã match.
3. Bộ lọc lưu bền (như setting), `getDeck` luôn áp dụng bộ lọc đang lưu → không truyền filter qua query.
4. **Undo không giới hạn số bước**, theo thứ tự ngược thời gian. Undo một lượt like đã tạo match chỉ được khi match chưa có tin nhắn và lịch hẹn.
5. Quẹt cùng 1 hồ sơ 2 lần (ví dụ giữ phím →) trả `ALREADY_SWIPED`, lượt đầu được giữ.
6. Match xảy ra khi đối phương đã like mình trước. v1 local: danh sách "đã like mình" là dữ liệu mẫu ẩn.

## Data model

### Candidate
| Field | Kiểu | Ghi chú |
|---|---|---|
| `profile` | PublicProfile | Xem [profile](profile.md) |
| `score` | int 0–100 | |
| `breakdown.sameSpecies` | Species[] | Loài cả hai cùng nuôi |
| `breakdown.sharedInterests` | string[] | Viết như đối phương nhập |
| `breakdown.sameCity` | boolean | |

### DiscoverFilters
| Field | Kiểu | Ràng buộc | Mặc định |
|---|---|---|---|
| `species` | Species[] | tập con của 5 loài, rỗng = tất cả | `[]` |
| `city` | string \| null | 2–60 | `null` |
| `interests` | string[] | ≤ 10, có ít nhất 1 trùng | `[]` |
| `minScore` | int | 0–100 | `0` |

### Swipe
| Field | Kiểu | Ví dụ |
|---|---|---|
| `id` | string | `"swp_8c1d0e2f4a6b"` |
| `targetProfileId` | string | `"own_linh09"` |
| `action` | `like` \| `pass` | `"like"` |
| `createdAt` | ISO | `"2026-12-10T02:14:09.512Z"` |

## Endpoints

### GET /discover/candidates — Lấy deck
- Bridge: `getDeck({ limit?, cursor? })` · IPC: `discover:deck`
- Query params:

| Tên | Kiểu | Mặc định | Ràng buộc |
|---|---|---|---|
| `limit` | int | 10 | 1–30 |
| `cursor` | string | – | `meta.nextCursor` trang trước |

- Response 200:
```json
{
  "ok": true,
  "data": [
    {
      "profile": {
        "id": "own_linh09",
        "displayName": "Ngô Khánh Linh",
        "avatarUrl": "media://photos/own_linh09.webp",
        "city": "Hà Nội",
        "district": "Long Biên",
        "bio": "Milo cũng là corgi! Đang tìm bạn cho Milo học lớp huấn luyện nhóm ở Long Biên.",
        "interests": ["đi dạo", "cafe thú cưng", "huấn luyện"],
        "pets": [
          {
            "id": "pet_milo09", "ownerId": "own_linh09", "name": "Milo", "species": "dog", "breed": "Corgi",
            "ageMonths": 15, "sex": "male", "size": "M", "energy": 5, "vaccinated": true, "neutered": false,
            "temperament": ["tăng động", "thông minh"], "bio": "Biết ngồi, bắt tay và giả chết.",
            "photos": ["media://photos/pet_milo09-1.webp", "media://photos/pet_milo09-2.webp", "media://photos/pet_milo09-3.webp"],
            "createdAt": "2026-09-14T03:20:00.000Z", "updatedAt": "2026-11-02T12:45:00.000Z"
          }
        ],
        "lastActiveAt": "2026-12-10T08:15:00.000Z"
      },
      "score": 85,
      "breakdown": { "sameSpecies": ["dog"], "sharedInterests": ["đi dạo", "cafe thú cưng"], "sameCity": true }
    }
  ],
  "meta": { "nextCursor": "k_Wzg1LCIyMDI2LTEyLTEwVDA4OjE1OjAwLjAwMFoiLCJvd25fbGluaDA5Il0=", "total": 7 }
}
```
- Thứ tự deck: `score` giảm dần → `lastActiveAt` mới nhất trước → `profile.id` tăng dần.
- `nextCursor` là chuỗi opaque ghi **vị trí** của ứng viên cuối trang (không phải offset). Trang sau = các ứng viên còn lại đứng
  sau vị trí đó, nên quẹt hết trang trước rồi tải tiếp không bỏ sót ai. `total` = số ứng viên còn lại của cả deck.
- Deck rỗng: `data: []`, `meta.total: 0`. UI phân biệt "hết người" (bộ lọc trống) với "bộ lọc quá hẹp" bằng cách gợi ý nới bộ lọc.
- Errors: `400 BAD_REQUEST` (cursor hỏng), `403 PROFILE_REQUIRED`, `422 VALIDATION_ERROR` (`limit`)

### GET /discover/filters — Đọc bộ lọc
- Bridge: `getFilters()` · IPC: `discover:getFilters`
- Response 200:
```json
{ "ok": true, "data": { "species": [], "city": null, "interests": [], "minScore": 0 } }
```

### PUT /discover/filters — Lưu bộ lọc (thay toàn bộ)
- Bridge: `setFilters(filters)` · IPC: `discover:setFilters`
- Request body:
```json
{ "species": ["dog"], "city": "Hà Nội", "interests": ["chạy bộ", "đi dạo"], "minScore": 50 }
```
- Response 200: bộ lọc đã lưu (đã trim, bỏ loài trùng).
- Errors: `422 VALIDATION_ERROR` – ví dụ `{ "field": "species[0]", "issue": "invalid_value" }`, `{ "field": "minScore", "issue": "out_of_range" }`

### POST /discover/swipes — Quẹt
- Bridge: `swipe({ targetProfileId, action })` · IPC: `discover:swipe`
- Request body:
```json
{ "targetProfileId": "own_linh09", "action": "like" }
```
- Response 201 – tạo match:
```json
{
  "ok": true,
  "data": {
    "swipe": { "id": "swp_8c1d0e2f4a6b", "targetProfileId": "own_linh09", "action": "like", "createdAt": "2026-12-10T02:14:09.512Z" },
    "match": {
      "id": "mat_5b7e9a0c2d41",
      "profile": { "id": "own_linh09", "displayName": "Ngô Khánh Linh", "...": "PublicProfile đầy đủ" },
      "score": 85,
      "createdAt": "2026-12-10T02:14:09.512Z",
      "lastMessage": null,
      "unreadCount": 0,
      "nextPlaydate": null
    },
    "remaining": 6
  }
}
```
- Response 201 – không match / pass: `"match": null`.
- Khi có match, main cũng bắn sự kiện `match:new`.
- Errors: `404 NOT_FOUND` (hồ sơ không còn), `409 ALREADY_SWIPED`, `422 VALIDATION_ERROR` (`action` sai, tự quẹt mình), `403 PROFILE_REQUIRED`

### POST /discover/swipes/undo — Hoàn tác lượt quẹt gần nhất
- Bridge: `undoSwipe()` · IPC: `discover:undo`
- Request: không có body.
- Response 200:
```json
{
  "ok": true,
  "data": {
    "swipe": { "id": "swp_000005", "targetProfileId": "own_son12", "action": "pass", "createdAt": "2026-12-09T12:02:00.000Z" },
    "removedMatchId": null
  }
}
```
  Hồ sơ vừa undo quay lại deck (nếu khớp bộ lọc). `removedMatchId` khác null → UI xoá match đó khỏi danh sách.
- Errors:
  - `409 NOTHING_TO_UNDO` – *"Không còn lượt quẹt nào để hoàn tác."*
  - `409 UNDO_NOT_ALLOWED` – *"Hai bạn đã nhắn tin hoặc hẹn nhau nên không thể hoàn tác. Hãy dùng "Bỏ match" nếu muốn."*

## Changelog
| Ngày | Thay đổi |
|---|---|
| 2026-12-10 | v1 |
