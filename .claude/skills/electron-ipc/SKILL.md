---
name: electron-ipc
description: Thêm kênh IPC an toàn giữa renderer và Electron main process (lưu dữ liệu, gọi AI, notification, file). Dùng khi renderer cần thứ chỉ main process làm được.
---

# Thêm IPC

1. `electron/main.cjs`: `ipcMain.handle('<domain>:<action>', async (_e, payload) => ...)`. **Validate payload** (kiểu, độ dài) trước khi dùng.
2. `electron/preload.cjs`: thêm hàm vào object `pawmatch` → `ipcRenderer.invoke('<domain>:<action>', payload)`. Không expose `ipcRenderer` thô.
3. `src/lib/api.ts`: thêm chữ ký vào `PawMatchBridge` + bản fallback trong `webFallback` (để `dev:web` và unit test chạy được).
4. Logic nặng đặt trong module riêng ở `electron/` và export để unit test (inject dependency).
5. Không bao giờ trả secret (API key, đường dẫn hệ thống nhạy cảm) về renderer.
6. Thêm unit test cho module mới và cập nhật e2e nếu là luồng chính.
