// Mock cho design/api/playdates.md
import { delay, fail, ID_PATTERN, invalid, newId, nowIso, ok, paginate, Validator } from '../common/helpers';
import type { ApiFailure, ApiPage, ApiResult } from '../common/types';
import { findProfile, isFailure, requireMe, toPlaydate } from '../derive';
import { store } from '../store';
import type { PlaydateRecord } from './data';
import {
  ACTIVITIES, PLAYDATE_LIMITS, REMINDER_OPTIONS,
  type Activity, type ActivitySuggestions, type CancelPlaydateInput, type CreatePlaydateInput, type Playdate, type PlaydateQuery, type UpdatePlaydateInput,
} from './types';

const NOT_FOUND_MSG = 'Không tìm thấy lịch hẹn này.';

function validateFields(v: Validator, input: UpdatePlaydateInput, partial: boolean): void {
  v.oneOf('activity', input.activity, ACTIVITIES, partial);
  if (input.place === undefined) {
    if (!partial) v.add('place', 'required');
  } else if (typeof input.place !== 'object' || input.place === null) {
    v.add('place', 'invalid_format');
  } else {
    v.string('place.name', input.place.name, PLAYDATE_LIMITS.placeName);
    v.string('place.address', input.place.address, { max: PLAYDATE_LIMITS.placeAddress.max, nullable: true, optional: true });
  }
  const start = v.isoDate('startsAt', input.startsAt, partial);
  if (start) {
    const diff = start.getTime() - Date.now();
    if (diff <= 0) v.add('startsAt', 'in_past');
    else if (diff > PLAYDATE_LIMITS.maxDaysAhead * 86_400_000) v.add('startsAt', 'out_of_range');
  }
  v.int('durationMinutes', input.durationMinutes, PLAYDATE_LIMITS.durationMinutes.min, PLAYDATE_LIMITS.durationMinutes.max, partial);
  v.string('note', input.note, { max: PLAYDATE_LIMITS.note.max, optional: true, nullable: true });
  if (input.reminderMinutesBefore !== undefined && input.reminderMinutesBefore !== null) {
    v.oneOf('reminderMinutesBefore', input.reminderMinutesBefore, REMINDER_OPTIONS);
  }
}

/** Trùng giờ với một lịch `scheduled` khác (bất kỳ match nào) → PLAYDATE_CONFLICT. */
function findOverlap(startsAt: string, durationMinutes: number, ignoreId?: string): Playdate | undefined {
  const s = new Date(startsAt).getTime();
  const e = s + durationMinutes * 60_000;
  return store.playdates
    .filter((p) => p.id !== ignoreId)
    .map(toPlaydate)
    .find((p) => {
      if (p.status !== 'scheduled') return false;
      const ps = new Date(p.startsAt).getTime();
      return s < ps + p.durationMinutes * 60_000 && ps < e;
    });
}

function conflictError(other: Playdate): ApiFailure {
  const time = new Date(other.startsAt).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' });
  return fail('PLAYDATE_CONFLICT', `Bạn đã có lịch với ${other.partner.displayName} lúc ${time}. Hãy chọn giờ khác.`, [{ field: 'startsAt', issue: 'invalid_value' }]);
}

function findRecord(id: string): PlaydateRecord | undefined {
  return ID_PATTERN.test(id) ? store.playdates.find((p) => p.id === id) : undefined;
}

/** `playdate:list` – GET /playdates?scope=&matchId=&page=&pageSize= */
export async function listPlaydates(query: PlaydateQuery = {}): Promise<ApiPage<Playdate>> {
  await delay();
  const me = requireMe();
  if (isFailure(me)) return me;
  const scope = query.scope ?? 'upcoming';
  const v = new Validator();
  v.oneOf('scope', scope, ['upcoming', 'past', 'all'] as const);
  v.string('matchId', query.matchId, { max: 40, optional: true, pattern: ID_PATTERN });
  if (!v.valid) return invalid(v.issues);

  const all = store.playdates.filter((p) => !query.matchId || p.matchId === query.matchId).map(toPlaydate);
  const items =
    scope === 'upcoming'
      ? all.filter((p) => p.status === 'scheduled').sort((a, b) => a.startsAt.localeCompare(b.startsAt))
      : scope === 'past'
        ? all.filter((p) => p.status !== 'scheduled').sort((a, b) => b.startsAt.localeCompare(a.startsAt))
        : all.sort((a, b) => b.startsAt.localeCompare(a.startsAt));
  return paginate(items, query.page, query.pageSize);
}

/** `playdate:get` – GET /playdates/:playdateId */
export async function getPlaydate(playdateId: string): Promise<ApiResult<Playdate>> {
  await delay();
  const me = requireMe();
  if (isFailure(me)) return me;
  const rec = findRecord(playdateId);
  return rec ? ok(toPlaydate(rec)) : fail('NOT_FOUND', NOT_FOUND_MSG);
}

/** `playdate:create` – POST /playdates */
export async function createPlaydate(input: CreatePlaydateInput): Promise<ApiResult<Playdate>> {
  await delay();
  const me = requireMe();
  if (isFailure(me)) return me;
  const v = new Validator();
  v.string('matchId', input.matchId, { max: 40, pattern: ID_PATTERN });
  validateFields(v, input, false);
  if (!v.valid) return invalid(v.issues);
  if (!store.matches.some((m) => m.id === input.matchId)) return fail('NOT_FOUND', 'Không tìm thấy match này. Có thể hai bạn đã bỏ match.');

  const overlap = findOverlap(input.startsAt, input.durationMinutes);
  if (overlap) return conflictError(overlap);

  const now = nowIso();
  const rec: PlaydateRecord = {
    id: newId('pd'),
    matchId: input.matchId,
    createdBy: me.id,
    activity: input.activity,
    place: { name: input.place.name.trim(), address: input.place.address?.trim() || null },
    startsAt: new Date(input.startsAt).toISOString(),
    durationMinutes: input.durationMinutes,
    note: input.note?.trim() || null,
    reminderMinutesBefore: input.reminderMinutesBefore ?? null,
    cancelled: false,
    cancelReason: null,
    createdAt: now,
    updatedAt: now,
  };
  store.playdates.push(rec);
  return ok(toPlaydate(rec));
}

/** `playdate:update` – PATCH /playdates/:playdateId. Chỉ sửa được lịch `scheduled`. */
export async function updatePlaydate(playdateId: string, input: UpdatePlaydateInput): Promise<ApiResult<Playdate>> {
  await delay();
  const me = requireMe();
  if (isFailure(me)) return me;
  const rec = findRecord(playdateId);
  if (!rec) return fail('NOT_FOUND', NOT_FOUND_MSG);
  if (toPlaydate(rec).status !== 'scheduled') return fail('CONFLICT', 'Lịch hẹn đã diễn ra hoặc đã huỷ nên không thể chỉnh sửa.');

  const v = new Validator();
  validateFields(v, input, true);
  if (!v.valid) return invalid(v.issues);

  const startsAt = input.startsAt ? new Date(input.startsAt).toISOString() : rec.startsAt;
  const duration = input.durationMinutes ?? rec.durationMinutes;
  const overlap = findOverlap(startsAt, duration, rec.id);
  if (overlap) return conflictError(overlap);

  if (input.activity !== undefined) rec.activity = input.activity;
  if (input.place !== undefined) rec.place = { name: input.place.name.trim(), address: input.place.address?.trim() || null };
  if (input.note !== undefined) rec.note = input.note?.trim() || null;
  if (input.reminderMinutesBefore !== undefined) rec.reminderMinutesBefore = input.reminderMinutesBefore;
  rec.startsAt = startsAt;
  rec.durationMinutes = duration;
  rec.updatedAt = nowIso();
  return ok(toPlaydate(rec));
}

/** `playdate:cancel` – POST /playdates/:playdateId/cancel */
export async function cancelPlaydate(playdateId: string, input: CancelPlaydateInput = {}): Promise<ApiResult<Playdate>> {
  await delay();
  const me = requireMe();
  if (isFailure(me)) return me;
  const rec = findRecord(playdateId);
  if (!rec) return fail('NOT_FOUND', NOT_FOUND_MSG);
  const v = new Validator();
  v.string('reason', input.reason, { max: PLAYDATE_LIMITS.cancelReason.max, optional: true, nullable: true });
  if (!v.valid) return invalid(v.issues);
  if (toPlaydate(rec).status !== 'scheduled') return fail('CONFLICT', 'Lịch hẹn đã diễn ra hoặc đã huỷ trước đó.');

  rec.cancelled = true;
  rec.cancelReason = input.reason?.trim() || null;
  rec.updatedAt = nowIso();
  return ok(toPlaydate(rec));
}

const IDEAS: Record<Activity, { title: string; reason: string }> = {
  walk: { title: 'Đi dạo buổi chiều quanh hồ', reason: 'Nhẹ nhàng, hợp lần gặp đầu để hai bé làm quen.' },
  park: { title: 'Picnic ở công viên', reason: 'Không gian rộng, thú nhỏ có chỗ trú khi sợ.' },
  cafe: { title: 'Cafe thú cưng', reason: 'Có đồ ăn cho cả người và thú, phù hợp bé ít vận động.' },
  run: { title: 'Chạy bộ sáng sớm', reason: 'Cả hai bé đều nhiều năng lượng.' },
  training: { title: 'Lớp huấn luyện nhóm', reason: 'Bé học cách giao tiếp với bạn mới dưới sự hướng dẫn.' },
  home: { title: 'Gặp tại nhà một bạn', reason: 'Mèo và thú nhỏ thường căng thẳng ở nơi lạ.' },
  other: { title: 'Hội chợ thú cưng cuối tuần', reason: 'Nhiều hoạt động, dễ bắt chuyện.' },
};

/** `playdate:suggest` – POST /playdates/suggestions. Gợi ý theo loài + năng lượng của thú cưng 2 bên. */
export async function suggestActivities(matchId: string): Promise<ApiResult<ActivitySuggestions>> {
  await delay();
  const me = requireMe();
  if (isFailure(me)) return me;
  const match = ID_PATTERN.test(matchId) ? store.matches.find((m) => m.id === matchId) : undefined;
  const other = match ? findProfile(match.profileId) : undefined;
  if (!other) return fail('NOT_FOUND', 'Không tìm thấy match này. Có thể hai bạn đã bỏ match.');

  const pets = [...me.pets, ...other.pets];
  const allDogs = pets.every((p) => p.species === 'dog');
  const avgEnergy = pets.reduce((s, p) => s + p.energy, 0) / pets.length;
  const picks: Activity[] = allDogs
    ? avgEnergy >= 4 ? ['run', 'park', 'training'] : ['walk', 'cafe', 'training']
    : pets.some((p) => p.species === 'cat') ? ['cafe', 'home', 'other'] : ['park', 'home', 'walk'];
  return ok({ suggestions: picks.map((activity) => ({ activity, ...IDEAS[activity] })), source: 'offline' });
}
