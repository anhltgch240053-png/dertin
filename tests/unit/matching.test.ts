import { compatibilityScore } from '@/lib/matching';
import type { OwnerProfile } from '@/lib/types';

const base = (over: Partial<OwnerProfile>): OwnerProfile => ({
  id: 'x', displayName: 'X', city: 'Hà Nội', interests: [], pets: [], ...over,
});
const dog = { id: 'p', name: 'Lu', species: 'dog' as const, ageYears: 2, size: 'M' as const, energy: 4 as const };
const cat = { ...dog, id: 'c', species: 'cat' as const };

describe('compatibilityScore', () => {
  it('cho 100 điểm khi cùng loài, cùng sở thích, cùng thành phố', () => {
    const a = base({ pets: [dog], interests: ['đi dạo'] });
    const b = base({ pets: [dog], interests: ['Đi dạo'] });
    expect(compatibilityScore(a, b)).toBe(100);
  });

  it('cho 0 điểm khi không có gì chung', () => {
    const a = base({ pets: [dog], interests: ['chạy bộ'], city: 'Hà Nội' });
    const b = base({ pets: [cat], interests: ['cafe'], city: 'TP.HCM' });
    expect(compatibilityScore(a, b)).toBe(0);
  });

  it('không lỗi khi cả hai chưa có sở thích', () => {
    expect(compatibilityScore(base({}), base({}))).toBe(20);
  });
});
