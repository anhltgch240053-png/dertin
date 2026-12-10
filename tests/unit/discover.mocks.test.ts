import { beforeEach, describe, expect, it } from 'vitest';
import { clearListeners, configureMocks, mockApi, resetMockStore } from '@/mocks';
import type { DiscoverFilters, SwipeInput } from '@/mocks/discover/types';

beforeEach(() => {
  configureMocks({ latencyMs: 0, autoReply: false });
  resetMockStore();
  clearListeners();
});

describe('discover – phân trang deck', () => {
  it('quẹt hết trang 1 rồi tải trang 2: không bỏ sót ai', async () => {
    const all = await mockApi.getDeck({ limit: 30 });
    if (!all.ok) throw new Error(all.error.message);
    const expectedOrder = all.data.map((c) => c.profile.id);
    expect(expectedOrder.length).toBeGreaterThan(3);

    const p1 = await mockApi.getDeck({ limit: 3 });
    if (!p1.ok) throw new Error(p1.error.message);
    expect(p1.data.map((c) => c.profile.id)).toEqual(expectedOrder.slice(0, 3));
    for (const c of p1.data) {
      const res = await mockApi.swipe({ targetProfileId: c.profile.id, action: 'pass' });
      expect(res.ok).toBe(true);
    }

    const p2 = await mockApi.getDeck({ limit: 3, cursor: p1.meta.nextCursor });
    if (!p2.ok) throw new Error(p2.error.message);
    expect(p2.data.map((c) => c.profile.id)).toEqual(expectedOrder.slice(3, 6));
  });

  it('đi hết deck bằng cursor (không quẹt) thì gặp đủ mọi người, đúng thứ tự', async () => {
    const all = await mockApi.getDeck({ limit: 30 });
    if (!all.ok) throw new Error(all.error.message);
    const seen: string[] = [];
    let cursor: string | null = null;
    do {
      const page = await mockApi.getDeck({ limit: 2, cursor });
      if (!page.ok) throw new Error(page.error.message);
      seen.push(...page.data.map((c) => c.profile.id));
      cursor = page.meta.nextCursor;
    } while (cursor);
    expect(seen).toEqual(all.data.map((c) => c.profile.id));
  });

  it('cursor hỏng → BAD_REQUEST', async () => {
    const res = await mockApi.getDeck({ cursor: 'not-a-cursor' });
    expect(!res.ok && res.error.code).toBe('BAD_REQUEST');
  });
});

describe('discover – đầu vào sai không làm crash', () => {
  it('swipe / setFilters / getDeck với đầu vào null hoặc undefined trả về lỗi, không throw', async () => {
    await expect(mockApi.swipe(undefined as unknown as SwipeInput)).resolves.toMatchObject({ ok: false, error: { code: 'BAD_REQUEST' } });
    await expect(mockApi.swipe(null as unknown as SwipeInput)).resolves.toMatchObject({ ok: false, error: { code: 'BAD_REQUEST' } });
    await expect(mockApi.setFilters(undefined as unknown as DiscoverFilters)).resolves.toMatchObject({ ok: false, error: { code: 'BAD_REQUEST' } });
    await expect(mockApi.getDeck(null as unknown as undefined)).resolves.toMatchObject({ ok: false, error: { code: 'BAD_REQUEST' } });
  });

  it('setFilters với field sai kiểu → VALIDATION_ERROR', async () => {
    const res = await mockApi.setFilters({ species: 'dog', city: 5, interests: null, minScore: 'x' } as unknown as DiscoverFilters);
    expect(!res.ok && res.error.code).toBe('VALIDATION_ERROR');
  });
});

describe('discover – undo', () => {
  it('undo lượt like mà match đã bị bỏ → removedMatchId = null', async () => {
    const liked = await mockApi.swipe({ targetProfileId: 'own_linh09', action: 'like' });
    if (!liked.ok || !liked.data.match) throw new Error('expected a match');
    const un = await mockApi.unmatch(liked.data.match.id);
    expect(un.ok).toBe(true);

    const undo = await mockApi.undoSwipe();
    expect(undo.ok && undo.data.removedMatchId).toBeNull();
  });
});
