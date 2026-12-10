import { FIRST_MESSAGE_HINT, formatPlaydateTime, messagePreview, speciesIcon } from '@/lib/format';

describe('speciesIcon', () => {
  it('icon theo loài, loài lạ → 🐾', () => {
    expect(['dog', 'cat', 'rabbit', 'bird', 'other'].map(speciesIcon)).toEqual(['🐶', '🐱', '🐰', '🐦', '🐾']);
    expect(speciesIcon('dragon')).toBe('🐾');
  });
});

describe('formatPlaydateTime', () => {
  it('hiển thị theo giờ Việt Nam (UTC+7), kể cả khi sang ngày mới', () => {
    // 23:00 UTC thứ Sáu 11/12/2026 = 06:00 thứ Bảy 12/12 ở Việt Nam
    expect(formatPlaydateTime('2026-12-11T23:00:00.000Z')).toBe('T7, 12/12 · 06:00');
    expect(formatPlaydateTime('2026-12-15T02:30:00.000Z')).toBe('T3, 15/12 · 09:30');
    expect(formatPlaydateTime('2026-12-13T17:05:00.000Z')).toBe('T2, 14/12 · 00:05');
  });

  it('chuỗi hỏng → rỗng', () => {
    expect(formatPlaydateTime('không phải ngày')).toBe('');
  });
});

describe('messagePreview', () => {
  const partner = 'own_lan01';
  const msg = (text: string, senderId = partner) => ({ text, senderId, createdAt: '2026-12-09T14:50:00.000Z' });

  it('chưa có tin → gợi ý gửi lời chào', () => {
    expect(messagePreview(null, partner)).toBe(FIRST_MESSAGE_HINT);
  });

  it('tin của đối phương giữ nguyên, tin của mình thêm "Bạn: "', () => {
    expect(messagePreview(msg('Chào bạn!'), partner)).toBe('Chào bạn!');
    expect(messagePreview(msg('Chốt nhé', 'own_me0001'), partner)).toBe('Bạn: Chốt nhé');
  });

  it('gộp khoảng trắng / xuống dòng và cắt tin dài, không cắt đôi emoji', () => {
    expect(messagePreview(msg('  Một\n\nhai   ba  '), partner)).toBe('Một hai ba');
    const long = messagePreview(msg('a'.repeat(100)), partner, 10);
    expect(long).toBe(`${'a'.repeat(9)}…`);
    expect(messagePreview(msg('🐶'.repeat(20)), partner, 5)).toBe(`${'🐶'.repeat(4)}…`);
  });
});
