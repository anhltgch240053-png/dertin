import { beforeEach, describe, expect, it } from 'vitest';
import { clearListeners, configureMocks, mockApi, resetMockStore } from '@/mocks';
import { PLAYDATE_TEST_OFFSET_HOURS } from './helpers/playdates';

const onEventForTest = mockApi.onEvent;

const hours = (h: number) => new Date(Date.now() + h * 3_600_000).toISOString();

beforeEach(() => {
  configureMocks({ latencyMs: 0, autoReply: false });
  resetMockStore();
  clearListeners();
});

describe('mock API – hợp đồng chung', () => {
  it('mọi kết quả có dạng { ok, data } hoặc { ok:false, error }', async () => {
    const good = await mockApi.getMe();
    expect(good).toMatchObject({ ok: true });
    const bad = await mockApi.getMatch('không-hợp-lệ');
    expect(bad).toEqual({ ok: false, error: { code: 'NOT_FOUND', message: expect.any(String) } });
  });

  it('chưa onboarding → getMe trả null, tính năng khác báo PROFILE_REQUIRED', async () => {
    resetMockStore({ onboarded: false });
    expect(await mockApi.getMe()).toEqual({ ok: true, data: null });
    const deck = await mockApi.getDeck();
    expect(!deck.ok && deck.error.code).toBe('PROFILE_REQUIRED');
  });
});

describe('profile', () => {
  it('onboarding báo lỗi theo từng field', async () => {
    resetMockStore({ onboarded: false });
    const res = await mockApi.createMe({
      displayName: 'A', city: 'Hà Nội', interests: [],
      firstPet: { name: '', species: 'dog', ageMonths: -1, sex: 'male', size: 'M', energy: 3, vaccinated: true, neutered: false },
    });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error.code).toBe('VALIDATION_ERROR');
      expect(res.error.details).toEqual(expect.arrayContaining([
        { field: 'displayName', issue: 'too_short' },
        { field: 'firstPet.name', issue: 'required' },
        { field: 'firstPet.ageMonths', issue: 'out_of_range' },
      ]));
    }
  });

  it('không cho xoá thú cưng cuối cùng', async () => {
    const res = await mockApi.deletePet('pet_mochi1');
    expect(!res.ok && res.error.code).toBe('LAST_PET');
  });
});

describe('discover', () => {
  it('deck không chứa người đã quẹt, sắp theo điểm giảm dần', async () => {
    const res = await mockApi.getDeck({ limit: 30 });
    if (!res.ok) throw new Error(res.error.message);
    const ids = res.data.map((c) => c.profile.id);
    expect(ids).not.toContain('own_lan01');
    expect(ids).not.toContain('own_son12');
    const scores = res.data.map((c) => c.score);
    expect(scores).toEqual([...scores].sort((a, b) => b - a));
    expect(res.meta).toEqual({ nextCursor: null, total: res.data.length });
  });

  it('like người đã like mình → tạo match, phát sự kiện; quẹt lại → ALREADY_SWIPED; undo → xoá match', async () => {
    const events: string[] = [];
    onEventForTest((e) => events.push(e.type));
    const res = await mockApi.swipe({ targetProfileId: 'own_linh09', action: 'like' });
    if (!res.ok) throw new Error(res.error.message);
    expect(res.data.match?.profile.id).toBe('own_linh09');
    expect(events).toEqual(['match:new']);

    const again = await mockApi.swipe({ targetProfileId: 'own_linh09', action: 'pass' });
    expect(!again.ok && again.error.code).toBe('ALREADY_SWIPED');

    const undo = await mockApi.undoSwipe();
    expect(undo.ok && undo.data.removedMatchId).toBe(res.data.match?.id);
  });

  it('không undo được lượt quẹt đã có tin nhắn', async () => {
    await mockApi.undoSwipe(); // pass own_son12
    await mockApi.undoSwipe(); // match mai11 chưa nhắn → được
    const res = await mockApi.undoSwipe(); // match quan02 đã nhắn
    expect(!res.ok && res.error.code).toBe('UNDO_NOT_ALLOWED');
  });
});

describe('matches & chat', () => {
  it('tìm match không phân biệt dấu, kèm số tin chưa đọc', async () => {
    const res = await mockApi.listMatches({ query: 'bo' });
    if (!res.ok) throw new Error(res.error.message);
    expect(res.data.map((m) => m.id)).toContain('mat_lan01');
    expect(res.data.find((m) => m.id === 'mat_lan01')?.unreadCount).toBe(2);
  });

  it('gửi tin idempotent theo clientId và markRead đưa unread về 0', async () => {
    const input = { text: '  Chào Mai!  ', clientId: 'c-0001-test' };
    const a = await mockApi.sendMessage('mat_mai11', input);
    const b = await mockApi.sendMessage('mat_mai11', input);
    expect(a.ok && b.ok && a.data.id === b.data.id && a.data.text).toBe('Chào Mai!');

    const read = await mockApi.markRead('mat_lan01');
    expect(read.ok && read.data.unreadCount).toBe(0);
  });

  it('phân trang tin nhắn bằng cursor', async () => {
    const p1 = await mockApi.listMessages('mat_lan01', { limit: 4 });
    if (!p1.ok) throw new Error(p1.error.message);
    expect(p1.data).toHaveLength(4);
    const p2 = await mockApi.listMessages('mat_lan01', { limit: 4, before: p1.meta.nextCursor });
    if (!p2.ok) throw new Error(p2.error.message);
    expect(p2.data).toHaveLength(2);
    expect(p2.meta.nextCursor).toBeNull();
    expect(p2.data.at(-1)!.createdAt < p1.data[0].createdAt).toBe(true);
  });

  it('bỏ match huỷ lịch hẹn sắp tới', async () => {
    const res = await mockApi.unmatch('mat_quan02');
    expect(res.ok && res.data.cancelledPlaydateIds).toEqual(['pd_quan001']);
  });
});

describe('playdates', () => {
  const base = { matchId: 'mat_mai11', activity: 'walk' as const, place: { name: 'Công viên Nghĩa Đô', address: null }, durationMinutes: 60 };

  it('từ chối giờ trong quá khứ', async () => {
    const res = await mockApi.createPlaydate({ ...base, startsAt: hours(-1) });
    expect(!res.ok && res.error.details).toEqual([{ field: 'startsAt', issue: 'in_past' }]);
  });

  it('tạo được lịch hợp lệ và báo PLAYDATE_CONFLICT khi trùng giờ', async () => {
    const created = await mockApi.createPlaydate({ ...base, startsAt: hours(PLAYDATE_TEST_OFFSET_HOURS), reminderMinutesBefore: 60 });
    expect(created.ok && created.data.status).toBe('scheduled');
    const clash = await mockApi.createPlaydate({ ...base, startsAt: hours(PLAYDATE_TEST_OFFSET_HOURS + 0.5) });
    expect(!clash.ok && clash.error.code).toBe('PLAYDATE_CONFLICT');
  });

  it('danh sách upcoming chỉ có lịch scheduled, sớm nhất trước', async () => {
    const res = await mockApi.listPlaydates();
    if (!res.ok) throw new Error(res.error.message);
    expect(res.data.map((p) => p.id)).toEqual(['pd_quan001', 'pd_lan002']);
    const past = await mockApi.listPlaydates({ scope: 'past' });
    expect(past.ok && past.data.map((p) => p.status)).toEqual(['cancelled', 'completed', 'completed']);
  });
});
