import { vnTime } from '../common/helpers';
import type { DiscoverFilters, Swipe } from './types';

/** Bản ghi nội bộ: thêm `matchId` để Undo biết lượt quẹt nào đã tạo match. */
export interface SwipeRecord extends Swipe {
  matchId: string | null;
}

export const DEFAULT_FILTERS: DiscoverFilters = { species: [], city: null, interests: [], minScore: 0 };

/** Thứ tự mảng = thứ tự Undo (phần tử cuối được undo trước). */
export function seedSwipes(): SwipeRecord[] {
  return [
    { id: 'swp_000001', targetProfileId: 'own_lan01', action: 'like', createdAt: vnTime(-20, 21, 5), matchId: 'mat_lan01' },
    { id: 'swp_000002', targetProfileId: 'own_duc04', action: 'like', createdAt: vnTime(-15, 12, 40), matchId: 'mat_duc04' },
    { id: 'swp_000003', targetProfileId: 'own_quan02', action: 'like', createdAt: vnTime(-9, 7, 10), matchId: 'mat_quan02' },
    { id: 'swp_000004', targetProfileId: 'own_mai11', action: 'like', createdAt: vnTime(-1, 19, 0), matchId: 'mat_mai11' },
    { id: 'swp_000005', targetProfileId: 'own_son12', action: 'pass', createdAt: vnTime(-1, 19, 2), matchId: null },
  ];
}
