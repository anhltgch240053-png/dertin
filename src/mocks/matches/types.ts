// Đặc tả: design/api/matches.md
import type { Id, IsoDateTime, PageQuery } from '../common/types';
import type { PublicProfile } from '../profile/types';

export interface MessagePreview {
  text: string;
  senderId: Id;
  createdAt: IsoDateTime;
}

export interface Match {
  id: Id;
  profile: PublicProfile;
  score: number;
  createdAt: IsoDateTime;
  lastMessage: MessagePreview | null;
  /** Số tin nhắn của đối phương chưa đọc. */
  unreadCount: number;
  /** Lịch hẹn `scheduled` gần nhất trong tương lai. */
  nextPlaydate: { id: Id; startsAt: IsoDateTime } | null;
}

export interface MatchListQuery extends PageQuery {
  /** Tìm theo tên chủ nuôi hoặc tên thú cưng, không phân biệt dấu. */
  query?: string;
  /** `recent` (mặc định): hoạt động gần nhất trước. `score`: điểm hợp cao trước. */
  sort?: 'recent' | 'score';
}

export interface UnmatchResult {
  matchId: Id;
  /** Các lịch hẹn sắp tới bị huỷ tự động. */
  cancelledPlaydateIds: Id[];
}
