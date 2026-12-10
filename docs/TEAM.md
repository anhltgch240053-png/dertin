# Phân công & nhánh

> Điền tên thành viên vào cột "Người phụ trách". Mỗi người chỉ commit vào nhánh của mình, xong thì mở PR merge về `main`.

| Nhánh | Người phụ trách | Phạm vi | Thư mục chính |
|---|---|---|---|
| `main` | Cả nhóm (lead review) | Khung, CLAUDE.md, CI, design system | toàn repo |
| `feature/onboarding-profile` | Thành viên 1 | Onboarding, hồ sơ chủ nuôi + thú cưng, lưu dữ liệu local | `src/features/onboarding`, `electron/` (store) |
| `feature/discover-swipe` | Thành viên 2 | Card quẹt, Like/Pass, bộ lọc, thuật toán match, modal match | `src/features/discover`, `src/lib/matching.ts` |
| `feature/matches-chat` | Thành viên 3 | Danh sách match, nhắn tin | `src/features/matches`, `src/features/chat` |
| `feature/playdates` | Thành viên 4 | Tạo/xem lịch hẹn hoạt động, nhắc lịch | `src/features/playdates` |
| `feature/ai-assistant` | Thành viên 5 | Chatbot PawPal (Claude API), gợi ý câu mở đầu, gợi ý hoạt động | `src/features/assistant`, `electron/assistant.cjs` |

## Quy trình
```bash
git switch feature/<nhánh-của-bạn>
git merge main                # cập nhật trước khi code
# ... code + test ...
npm run test:all
git commit -m "feat(<phạm-vi>): mô tả"
git push -u origin feature/<nhánh-của-bạn>
# Mở Pull Request vào main → CI xanh → 1 người review → Merge
```
