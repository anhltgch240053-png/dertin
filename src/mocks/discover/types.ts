// Đặc tả: design/api/discover.md
import type { Id, IsoDateTime } from '../common/types';
import type { Match } from '../matches/types';
import type { PublicProfile, Species } from '../profile/types';

export interface ScoreBreakdown {
  /** Loài thú cưng cả hai cùng nuôi (+50 nếu có ít nhất 1). */
  sameSpecies: Species[];
  /** Sở thích chung (tối đa +30, theo Jaccard). */
  sharedInterests: string[];
  /** Cùng thành phố (+20). */
  sameCity: boolean;
}

export interface Candidate {
  profile: PublicProfile;
  /** 0–100, tính bởi `compatibilityScore` trong src/lib/matching.ts. */
  score: number;
  breakdown: ScoreBreakdown;
}

export interface DiscoverFilters {
  /** Rỗng = mọi loài. */
  species: Species[];
  /** null = mọi thành phố. */
  city: string | null;
  /** Rỗng = không lọc. Có giá trị = ứng viên phải có ít nhất 1 sở thích trong danh sách. */
  interests: string[];
  minScore: number;
}

export interface DeckQuery {
  /** Mặc định 10, từ 1 đến 30. */
  limit?: number;
  cursor?: string | null;
}

export const SWIPE_ACTIONS = ['like', 'pass'] as const;
export type SwipeAction = (typeof SWIPE_ACTIONS)[number];

export interface Swipe {
  id: Id;
  targetProfileId: Id;
  action: SwipeAction;
  createdAt: IsoDateTime;
}

export interface SwipeInput {
  targetProfileId: Id;
  action: SwipeAction;
}

export interface SwipeResult {
  swipe: Swipe;
  /** Khác null khi lượt like này tạo match (đối phương đã like trước). */
  match: Match | null;
  /** Số ứng viên còn lại trong deck theo bộ lọc hiện tại. */
  remaining: number;
}

export interface UndoResult {
  swipe: Swipe;
  /** Id match bị xoá theo lượt undo (nếu lượt quẹt đó đã tạo match). */
  removedMatchId: Id | null;
}
