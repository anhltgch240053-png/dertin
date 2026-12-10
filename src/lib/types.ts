// Kiểu dùng riêng cho UI và thuật toán chấm điểm.
// Kiểu dữ liệu của API (Pet, Match, Playdate, Message…) nằm DUY NHẤT ở src/mocks/<module>/types.ts – không khai báo lại ở đây.
import type { AssistantMessage } from '@/mocks/assistant/types';
import type { Species } from '@/mocks/profile/types';

export type { Species };

/** Dữ liệu tối thiểu về một thú cưng mà `compatibilityScore` cần (src/mocks/derive.ts chuyển từ `Pet` của API sang). */
export interface ScoringPet {
  id: string;
  name: string;
  species: Species;
  breed?: string;
  ageYears: number;
  size: 'S' | 'M' | 'L';
  energy: 1 | 2 | 3 | 4 | 5;
}

/** Đầu vào của `compatibilityScore` (src/lib/matching.ts). */
export interface OwnerProfile {
  id: string;
  displayName: string;
  city: string;
  bio?: string;
  interests: string[]; // vd. 'đi dạo', 'cafe thú cưng', 'chạy bộ'
  pets: ScoringPet[];
}

/** Một tin trong hội thoại với PawPal. */
export type ChatMessage = AssistantMessage;

export type Route = 'discover' | 'matches' | 'chat' | 'playdates' | 'profile';

/** Ngữ cảnh khi chuyển màn, vd. mở Tin nhắn / Hẹn đi chơi cho đúng một match. */
export interface NavParams {
  matchId?: string;
}

export type Navigate = (route: Route, params?: NavParams) => void;

/** Props mọi trang nhận từ App. Trang chưa cần thì bỏ qua. */
export interface PageProps {
  /** Match đang được chọn khi mở từ màn khác (Match → Tin nhắn / Hẹn đi chơi). */
  matchId?: string;
  onNavigate: Navigate;
}
