import { mockApi } from '@/mocks';
import type { PawMatchApiV1 } from './contract';

export { CHANNELS, EVENT_CHANNEL, type PawMatchApiV1 } from './contract';

/**
 * Phần API mà Electron (electron/preload.cjs) đã triển khai thật. Hiện có: `askAssistant`, `getAppInfo`.
 * Thêm kênh mới = thêm ở cả electron/main.cjs, electron/preload.cjs (CLAUDE.md, luật 1).
 */
export type PawMatchBridge = Partial<PawMatchApiV1>;

declare global {
  interface Window { pawmatch?: PawMatchBridge }
}

/**
 * Ghép API cho renderer: method nào Electron đã có thì dùng bản thật, còn lại tạm dùng mock in-memory
 * (src/mocks) để làm UI trước khi main process triển khai. Không có Electron (`npm run dev:web`, unit test) → toàn bộ là mock.
 */
export function createApi(bridge?: PawMatchBridge): PawMatchApiV1 {
  return bridge ? { ...mockApi, ...bridge } : mockApi;
}

/** Điểm truy cập duy nhất của renderer tới dữ liệu. Mọi method trả về `{ ok, data | error }`, không bao giờ reject. */
export const api: PawMatchApiV1 = createApi(typeof window !== 'undefined' ? window.pawmatch : undefined);
