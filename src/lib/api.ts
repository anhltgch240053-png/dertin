import { askAssistant as mockAskAssistant, getAppInfo as mockGetAppInfo } from '@/mocks/assistant/handlers';
import type { AppInfo, AskAssistantInput, AssistantReply } from '@/mocks/assistant/types';
import type { ApiResult } from '@/mocks/common/types';

/** Cầu nối renderer ↔ Electron main (xem electron/preload.cjs). Hợp đồng v1: design/api/README.md */
export interface PawMatchBridge {
  askAssistant(input: AskAssistantInput): Promise<ApiResult<AssistantReply>>;
  getAppInfo(): Promise<ApiResult<AppInfo>>;
}

declare global {
  interface Window { pawmatch?: PawMatchBridge }
}

/** Fallback khi chạy `npm run dev:web` (không có Electron): dùng mock, trả lời offline. */
const webFallback: PawMatchBridge = {
  askAssistant: mockAskAssistant,
  getAppInfo: mockGetAppInfo,
};

export const api: PawMatchBridge = typeof window !== 'undefined' && window.pawmatch ? window.pawmatch : webFallback;
