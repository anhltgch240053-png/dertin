import { afterEach, describe, expect, it, vi } from 'vitest';
import { configureMocks, mockApi, resetMockStore } from '@/mocks';
import { PLAYDATE_TEST_OFFSET_HOURS } from './helpers/playdates';

// Seed playdates are placed relative to "now", so a test that creates a playdate at a fixed offset
// from now can collide with a seed at some times of day. Run the check at every hour (UTC).
describe('playdates – test không phụ thuộc giờ chạy', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it.each(Array.from({ length: 24 }, (_, h) => h))('tạo lịch thử nghiệm không trùng dữ liệu mẫu lúc %i:00 UTC', async (hour) => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(Date.UTC(2026, 11, 10, hour, 0, 0)));
    configureMocks({ latencyMs: 0, autoReply: false });
    resetMockStore();

    const startsAt = new Date(Date.now() + PLAYDATE_TEST_OFFSET_HOURS * 3_600_000).toISOString();
    const res = await mockApi.createPlaydate({
      matchId: 'mat_mai11', activity: 'walk', place: { name: 'Công viên Nghĩa Đô', address: null }, durationMinutes: 60, startsAt,
    });
    expect(res.ok ? 'ok' : res.error.code).toBe('ok');
  });
});
