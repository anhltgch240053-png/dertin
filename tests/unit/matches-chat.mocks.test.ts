import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { configureMocks, mockApi, resetMockStore } from '@/mocks';
import { store } from '@/mocks/store';

beforeEach(() => {
  configureMocks({ latencyMs: 0, autoReply: false });
  resetMockStore();
});

afterEach(() => {
  vi.useRealTimers();
  configureMocks({ autoReply: false });
});

describe('matches – dữ liệu hỏng không làm crash', () => {
  it('match trỏ tới hồ sơ đã mất: listMatches vẫn chạy và bỏ qua match đó', async () => {
    store.matches.push({ id: 'mat_ghost1', profileId: 'own_ghost1', createdAt: new Date().toISOString() });
    const res = await mockApi.listMatches();
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.map((m) => m.id)).not.toContain('mat_ghost1');
      expect(res.data.length).toBe(4);
    }
  });

  it('getMatch trên match hỏng → NOT_FOUND thay vì throw', async () => {
    store.matches.push({ id: 'mat_ghost1', profileId: 'own_ghost1', createdAt: new Date().toISOString() });
    await expect(mockApi.getMatch('mat_ghost1')).resolves.toMatchObject({ ok: false, error: { code: 'NOT_FOUND' } });
  });
});

describe('chat – tin trả lời tự động', () => {
  it('vẫn trả lời sau 1,5 giây khi không reset', async () => {
    vi.useFakeTimers();
    configureMocks({ autoReply: true });
    await mockApi.sendMessage('mat_mai11', { text: 'Chào Mai!', clientId: 'c-auto-0001' });
    await vi.advanceTimersByTimeAsync(2000);
    const res = await mockApi.listMessages('mat_mai11');
    expect(res.ok && res.data.length).toBe(2);
  });

  it('resetMockStore huỷ tin trả lời đang chờ: không ghi vào store mới', async () => {
    vi.useFakeTimers();
    configureMocks({ autoReply: true });
    await mockApi.sendMessage('mat_mai11', { text: 'Chào Mai!', clientId: 'c-auto-0002' });
    resetMockStore();
    await vi.advanceTimersByTimeAsync(2000);
    const res = await mockApi.listMessages('mat_mai11');
    expect(res.ok && res.data.length).toBe(0);
  });
});
