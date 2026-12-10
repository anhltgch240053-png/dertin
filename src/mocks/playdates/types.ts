// Đặc tả: design/api/playdates.md
import type { Id, IsoDateTime, PageQuery } from '../common/types';

export const ACTIVITIES = ['walk', 'park', 'cafe', 'run', 'training', 'home', 'other'] as const;
export type Activity = (typeof ACTIVITIES)[number];

export const REMINDER_OPTIONS = [0, 15, 30, 60, 120, 1440] as const;
export type ReminderMinutes = (typeof REMINDER_OPTIONS)[number];

export const PLAYDATE_LIMITS = {
  placeName: { min: 2, max: 100 },
  placeAddress: { max: 200 },
  durationMinutes: { min: 15, max: 480 },
  note: { max: 500 },
  cancelReason: { max: 200 },
  maxDaysAhead: 180,
} as const;

export type PlaydateStatus = 'scheduled' | 'completed' | 'cancelled';

export interface Place {
  name: string;
  address: string | null;
}

export interface PlaydatePartner {
  id: Id;
  displayName: string;
  avatarUrl: string | null;
}

export interface Playdate {
  id: Id;
  matchId: Id;
  partner: PlaydatePartner;
  createdBy: Id;
  activity: Activity;
  place: Place;
  startsAt: IsoDateTime;
  durationMinutes: number;
  note: string | null;
  /** null = không nhắc. */
  reminderMinutesBefore: ReminderMinutes | null;
  /** `completed` được tính tự động khi đã qua giờ kết thúc mà chưa huỷ. */
  status: PlaydateStatus;
  cancelReason: string | null;
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
}

export interface PlaydateQuery extends PageQuery {
  /** `upcoming` (mặc định): scheduled, sớm nhất trước. `past`: completed + cancelled, gần nhất trước. */
  scope?: 'upcoming' | 'past' | 'all';
  matchId?: Id;
}

export interface CreatePlaydateInput {
  matchId: Id;
  activity: Activity;
  place: Place;
  startsAt: IsoDateTime;
  durationMinutes: number;
  note?: string | null;
  reminderMinutesBefore?: ReminderMinutes | null;
}

export type UpdatePlaydateInput = Partial<Omit<CreatePlaydateInput, 'matchId'>>;

export interface CancelPlaydateInput {
  reason?: string | null;
}

export interface ActivitySuggestion {
  activity: Activity;
  title: string;
  reason: string;
}

export interface ActivitySuggestions {
  suggestions: ActivitySuggestion[];
  source: 'claude' | 'offline';
}
