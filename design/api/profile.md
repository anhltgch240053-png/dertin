# Profile API

## Tổng quan
Hồ sơ chủ nuôi và thú cưng của người dùng trên máy. Phục vụ màn **Onboarding** (lần đầu mở app) và **Hồ sơ**.
Nhánh phụ trách: `feature/onboarding-profile`. Types: `src/mocks/profile/types.ts`. Mock: `src/mocks/profile/handlers.ts`.

- Base REST: `/api/v1/me`
- Auth: người dùng hiện tại. Chỉ đọc/ghi hồ sơ của chính mình.
- Quy ước chung, mã lỗi: [README](README.md).

## Giả định
1. Một máy = một người dùng. Hồ sơ người khác chỉ đọc qua Discover / Match (`PublicProfile`).
2. Hồ sơ luôn có **1–5 thú cưng**; onboarding tạo hồ sơ + thú cưng đầu tiên trong cùng một lệnh.
3. `Pet.ageMonths` (tháng) thay cho `ageYears` trong `src/lib/types.ts` vì nhiều bé dưới 1 tuổi. `derive.ts` chuyển đổi khi chấm điểm.
4. Thêm `sex: 'unknown'` cho thú nhỏ khó phân biệt (hamster, chim).
5. Ảnh được chọn bằng hộp thoại hệ điều hành **ở main process** (renderer không đọc file). Main kiểm tra JPEG/PNG/WebP ≤ 5 MB, chuyển sang WebP, lưu ở `userData/photos/`.
6. `avatarUrl` của chủ nuôi chưa có API để đổi trong v1; `null` → UI dùng ảnh đầu tiên của thú cưng đầu tiên.

## Data model

### Pet
| Field | Kiểu | Bắt buộc | Ràng buộc | Ví dụ |
|---|---|---|---|---|
| `id` | string | ✔ | `pet_…`, không đổi | `"pet_mochi1"` |
| `ownerId` | string | ✔ | | `"own_me0001"` |
| `name` | string | ✔ | 1–30 ký tự | `"Mochi"` |
| `species` | enum | ✔ | `dog` `cat` `rabbit` `bird` `other` | `"dog"` |
| `breed` | string \| null | ✔ | ≤ 50 | `"Corgi"` |
| `ageMonths` | int | ✔ | 0–360 | `26` |
| `sex` | enum | ✔ | `male` `female` `unknown` | `"male"` |
| `size` | enum | ✔ | `S` `M` `L` | `"M"` |
| `energy` | int | ✔ | 1 (điềm tĩnh) – 5 (rất năng động) | `4` |
| `vaccinated` | boolean | ✔ | | `true` |
| `neutered` | boolean | ✔ | | `false` |
| `temperament` | string[] | ✔ | ≤ 6 mục, mỗi mục ≤ 20 | `["thân thiện","ham ăn"]` |
| `bio` | string \| null | ✔ | ≤ 200 | `"Mê bóng tennis."` |
| `photos` | string[] | ✔ | ≤ 6, ảnh đầu là ảnh đại diện | `["media://photos/pet_mochi1-1.webp"]` |
| `createdAt`, `updatedAt` | ISO | ✔ | | `"2026-09-14T03:20:00.000Z"` |

### PublicProfile / MyProfile
| Field | Kiểu | Ràng buộc | Ghi chú |
|---|---|---|---|
| `id` | string | `own_…` | |
| `displayName` | string | 2–40 | |
| `avatarUrl` | string \| null | | |
| `city` | string | 2–60 | So khớp không phân biệt hoa thường khi chấm điểm |
| `district` | string \| null | ≤ 60 | |
| `bio` | string \| null | ≤ 300 | |
| `interests` | string[] | ≤ 10 mục, mỗi mục ≤ 30 | Gợi ý: `đi dạo`, `cafe thú cưng`, `chạy bộ`, `huấn luyện`, `chụp ảnh`, `cắm trại` |
| `pets` | Pet[] | 1–5 | |
| `lastActiveAt` | ISO | | |
| `createdAt`, `updatedAt` | ISO | | Chỉ có ở `MyProfile` |

## Endpoints

### GET /me — Lấy hồ sơ của tôi
- Bridge: `getMe()` · IPC: `profile:get`
- Auth: người dùng hiện tại (kể cả chưa onboarding)
- Response 200 – đã onboarding:
```json
{
  "ok": true,
  "data": {
    "id": "own_me0001",
    "displayName": "Minh Anh",
    "avatarUrl": null,
    "city": "Hà Nội",
    "district": "Cầu Giấy",
    "bio": "Sen của một bé corgi tăng động. Cuối tuần hay dắt Mochi ra công viên Nghĩa Đô, tìm bạn chạy cùng!",
    "interests": ["đi dạo", "cafe thú cưng", "chụp ảnh"],
    "pets": [
      {
        "id": "pet_mochi1", "ownerId": "own_me0001", "name": "Mochi", "species": "dog", "breed": "Corgi",
        "ageMonths": 26, "sex": "male", "size": "M", "energy": 4, "vaccinated": true, "neutered": false,
        "temperament": ["thân thiện", "ham ăn", "thích bóng"], "bio": "Mê bóng tennis, gặp ai cũng vẫy mông.",
        "photos": ["media://photos/pet_mochi1-1.webp", "media://photos/pet_mochi1-2.webp", "media://photos/pet_mochi1-3.webp"],
        "createdAt": "2026-09-14T03:20:00.000Z", "updatedAt": "2026-11-02T12:45:00.000Z"
      }
    ],
    "lastActiveAt": "2026-12-10T08:55:00.000Z",
    "createdAt": "2026-09-14T03:20:00.000Z",
    "updatedAt": "2026-11-02T12:45:00.000Z"
  }
}
```
- Response 200 – chưa onboarding: `{ "ok": true, "data": null }` → renderer chuyển sang Onboarding.
- Errors: `FORBIDDEN`, `STORAGE_ERROR`

### POST /me — Tạo hồ sơ (onboarding)
- Bridge: `createMe(input)` · IPC: `profile:create`
- Request body:
```json
{
  "displayName": "Minh Anh",
  "city": "Hà Nội",
  "district": "Cầu Giấy",
  "bio": null,
  "interests": ["đi dạo", "cafe thú cưng"],
  "firstPet": {
    "name": "Mochi", "species": "dog", "breed": "Corgi", "ageMonths": 26, "sex": "male",
    "size": "M", "energy": 4, "vaccinated": true, "neutered": false,
    "temperament": ["thân thiện"], "bio": null
  }
}
```
- Response 201: `MyProfile` như `GET /me` (thú cưng chưa có ảnh, `photos: []`).
- Errors:
  - `409 CONFLICT` – đã có hồ sơ
  - `422 VALIDATION_ERROR` – ví dụ `details: [{ "field": "firstPet.name", "issue": "required" }]`

### PATCH /me — Sửa hồ sơ
- Bridge: `updateMe(input)` · IPC: `profile:update`
- Request body (mọi field tuỳ chọn; `district`/`bio` gửi `null` để xoá):
```json
{ "district": "Tây Hồ", "interests": ["đi dạo", "chạy bộ", "chụp ảnh"] }
```
- Response 200: `MyProfile` sau khi sửa.
- Errors: `403 PROFILE_REQUIRED`, `422 VALIDATION_ERROR`

### POST /me/pets — Thêm thú cưng
- Bridge: `createPet(input)` · IPC: `pet:create`
- Request body: giống `firstPet` ở trên.
```json
{ "name": "Mít", "species": "cat", "breed": "Mèo ta", "ageMonths": 5, "sex": "female", "size": "S", "energy": 3, "vaccinated": true, "neutered": false }
```
- Response 201: `Pet` (`photos: []`).
- Errors: `403 PROFILE_REQUIRED`, `422 VALIDATION_ERROR` (gồm `{ "field": "pets", "issue": "too_many" }` khi đã đủ 5 bé)

### PATCH /me/pets/:petId — Sửa thú cưng
- Bridge: `updatePet(petId, input)` · IPC: `pet:update`
- Path params: `petId` – id thú cưng của tôi
- Request body: mọi field của `CreatePetInput` (tuỳ chọn) và `photos` – **chỉ được là tập con của ảnh hiện có** (để đổi thứ tự / xoá ảnh).
```json
{ "energy": 5, "photos": ["media://photos/pet_mochi1-3.webp", "media://photos/pet_mochi1-1.webp"] }
```
- Response 200: `Pet`.
- Errors: `404 NOT_FOUND`, `403 PROFILE_REQUIRED`, `422 VALIDATION_ERROR` (`photos` → `invalid_value` nếu có URL lạ hoặc trùng)

### DELETE /me/pets/:petId — Xoá thú cưng
- Bridge: `deletePet(petId)` · IPC: `pet:delete`
- Response 200: `{ "ok": true, "data": { "petId": "pet_mit0002" } }`
- Errors: `404 NOT_FOUND`, `409 LAST_PET` – *"Hồ sơ cần ít nhất 1 thú cưng. Hãy thêm bé khác trước khi xoá bé này."*

### POST /me/pets/:petId/photos — Thêm ảnh
- Bridge: `addPetPhoto(petId)` · IPC: `pet:addPhoto`
- Request: không có body ở IPC (main mở hộp thoại chọn file). REST: `multipart/form-data`, field `file`.
- Response 201:
```json
{ "ok": true, "data": { "added": true, "pet": { "id": "pet_mochi1", "photos": ["media://photos/pet_mochi1-1.webp", "media://photos/pet_mochi1-4f2a9c1e.webp"] } } }
```
  (rút gọn – `pet` là `Pet` đầy đủ). Người dùng bấm *Huỷ* ở hộp thoại → `added: false`, `pet` không đổi.
- Errors: `404 NOT_FOUND`, `422 VALIDATION_ERROR` (`photos: too_many` khi đủ 6 ảnh; `file: invalid_format` sai định dạng; `file: too_long` > 5 MB)

## Changelog
| Ngày | Thay đổi |
|---|---|
| 2026-12-10 | v1 |
