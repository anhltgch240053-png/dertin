import type { OwnerProfile } from './types';

/**
 * Điểm hợp nhau 0–100 giữa 2 chủ nuôi. KHUNG: thuật toán đơn giản để nhóm Discover mở rộng.
 * - 50 điểm: có ít nhất 1 loài thú cưng chung
 * - 30 điểm: tỉ lệ sở thích chung (Jaccard)
 * - 20 điểm: cùng thành phố
 */
export function compatibilityScore(a: OwnerProfile, b: OwnerProfile): number {
  const speciesA = new Set(a.pets.map((p) => p.species));
  const sameSpecies = b.pets.some((p) => speciesA.has(p.species));

  const ia = new Set(a.interests.map((s) => s.toLowerCase()));
  const ib = new Set(b.interests.map((s) => s.toLowerCase()));
  const union = new Set([...ia, ...ib]);
  const shared = [...ia].filter((x) => ib.has(x)).length;
  const jaccard = union.size === 0 ? 0 : shared / union.size;

  const sameCity = a.city.trim().toLowerCase() === b.city.trim().toLowerCase();

  return Math.round((sameSpecies ? 50 : 0) + jaccard * 30 + (sameCity ? 20 : 0));
}
