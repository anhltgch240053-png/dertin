// Đặc tả: design/api/chat.md
import type { Id, IsoDateTime } from '../common/types';

export const MESSAGE_LIMITS = { text: { min: 1, max: 1000 }, clientId: { min: 8, max: 64 }, pageLimit: { min: 1, max: 100 } } as const;

export interface Message {
  id: Id;
  matchId: Id;
  senderId: Id;
  text: string;
  createdAt: IsoDateTime;
  /** Thời điểm người nhận đọc; null = chưa đọc. */
  readAt: IsoDateTime | null;
  /** Khoá chống gửi trùng do client sinh (UUID). null với tin nhắn đến. */
  clientId: string | null;
}

export interface MessageQuery {
  /** Cursor `meta.nextCursor` của trang trước để tải tin cũ hơn. */
  before?: string | null;
  /** Mặc định 30, từ 1 đến 100. */
  limit?: number;
}

export interface SendMessageInput {
  text: string;
  clientId: string;
}

export interface MarkReadInput {
  /** Đánh dấu đã đọc đến tin này (bao gồm). Bỏ trống = tất cả. */
  upToMessageId?: Id;
}

export interface MarkReadResult {
  matchId: Id;
  unreadCount: number;
}

export interface OpenerSuggestions {
  /** Đúng 3 câu mở đầu, mỗi câu ≤ 160 ký tự. */
  suggestions: string[];
  source: 'claude' | 'offline';
}
