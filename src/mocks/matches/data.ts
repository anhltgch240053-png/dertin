import { vnTime } from '../common/helpers';

/** Bản ghi nội bộ. DTO `Match` (score, lastMessage, unreadCount…) được tính khi đọc. */
export interface MatchRecord {
  id: string;
  profileId: string;
  createdAt: string;
}

export function seedMatches(): MatchRecord[] {
  return [
    { id: 'mat_lan01', profileId: 'own_lan01', createdAt: vnTime(-20, 21, 5) },
    { id: 'mat_duc04', profileId: 'own_duc04', createdAt: vnTime(-15, 12, 40) },
    { id: 'mat_quan02', profileId: 'own_quan02', createdAt: vnTime(-9, 7, 10) },
    // Match mới, chưa nhắn tin – dùng để thử trạng thái "Gửi lời chào đầu tiên".
    { id: 'mat_mai11', profileId: 'own_mai11', createdAt: vnTime(-1, 19, 0) },
  ];
}
