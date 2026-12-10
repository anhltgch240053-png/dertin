import type { ChatMessage } from './types';

/** Cầu nối renderer ↔ Electron main (xem electron/preload.cjs). */
export interface PawMatchBridge {
  askAssistant(messages: ChatMessage[]): Promise<{ reply: string; source: 'claude' | 'offline' }>;
  getAppInfo(): Promise<{ version: string; aiEnabled: boolean }>;
}

declare global {
  interface Window { pawmatch?: PawMatchBridge }
}

/** Fallback khi chạy `npm run dev:web` (không có Electron): trả lời offline. */
const webFallback: PawMatchBridge = {
  async askAssistant() {
    return { reply: 'Mình là PawPal 🐾 (chế độ web, chưa nối AI). Chạy bản desktop để dùng trợ lý đầy đủ.', source: 'offline' };
  },
  async getAppInfo() {
    return { version: 'web', aiEnabled: false };
  },
};

export const api: PawMatchBridge = typeof window !== 'undefined' && window.pawmatch ? window.pawmatch : webFallback;
