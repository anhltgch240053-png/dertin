import { vnTime } from '../common/helpers';
import { ME_ID } from '../profile/data';
import type { Playdate } from './types';

/** Bản ghi nội bộ: `partner` và `status` (scheduled/completed) được tính khi đọc. */
export interface PlaydateRecord extends Omit<Playdate, 'partner' | 'status'> {
  cancelled: boolean;
}

const COFFEE = { name: 'Paw Cafe Trúc Bạch', address: '15 Trúc Bạch, Ba Đình, Hà Nội' };

export function seedPlaydates(): PlaydateRecord[] {
  return [
    {
      id: 'pd_quan001', matchId: 'mat_quan02', createdBy: ME_ID, activity: 'run',
      place: { name: 'Công viên Thống Nhất (cổng Trần Nhân Tông)', address: '354A Lê Duẩn, Đống Đa, Hà Nội' },
      startsAt: vnTime(2, 6, 0), durationMinutes: 90, note: 'Mang nước cho 2 bé, chạy 3km rồi nghỉ.',
      reminderMinutesBefore: 60, cancelled: false, cancelReason: null,
      createdAt: vnTime(-1, 22, 6), updatedAt: vnTime(-1, 22, 6),
    },
    {
      id: 'pd_lan002', matchId: 'mat_lan01', createdBy: 'own_lan01', activity: 'cafe', place: COFFEE,
      startsAt: vnTime(5, 9, 30), durationMinutes: 120, note: null,
      reminderMinutesBefore: 1440, cancelled: false, cancelReason: null,
      createdAt: vnTime(-1, 21, 52), updatedAt: vnTime(-1, 21, 52),
    },
    {
      id: 'pd_lan001', matchId: 'mat_lan01', createdBy: ME_ID, activity: 'cafe', place: COFFEE,
      startsAt: vnTime(-2, 9, 30), durationMinutes: 120, note: 'Đặt bàn ngoài sân cho 2 bé.',
      reminderMinutesBefore: 60, cancelled: true, cancelReason: 'Bơ bị đau chân, hẹn lại tuần sau.',
      createdAt: vnTime(-4, 21, 5), updatedAt: vnTime(-2, 19, 38),
    },
    {
      id: 'pd_duc001', matchId: 'mat_duc04', createdBy: 'own_duc04', activity: 'park',
      place: { name: 'Bãi đá sông Hồng', address: 'Ngõ 264 Âu Cơ, Tây Hồ, Hà Nội' },
      startsAt: vnTime(-6, 15, 0), durationMinutes: 180, note: 'Mang thảm và cà rốt cho Bông.',
      reminderMinutesBefore: null, cancelled: false, cancelReason: null,
      createdAt: vnTime(-12, 10, 0), updatedAt: vnTime(-12, 10, 0),
    },
    {
      id: 'pd_quan000', matchId: 'mat_quan02', createdBy: 'own_quan02', activity: 'walk',
      place: { name: 'Đường Thanh Niên (Hồ Tây)', address: 'Đường Thanh Niên, Ba Đình, Hà Nội' },
      startsAt: vnTime(-7, 6, 30), durationMinutes: 60, note: null,
      reminderMinutesBefore: 30, cancelled: false, cancelReason: null,
      createdAt: vnTime(-8, 7, 10), updatedAt: vnTime(-8, 7, 10),
    },
  ];
}
