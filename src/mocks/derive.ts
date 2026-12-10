// Tính các DTO từ bản ghi nội bộ, dùng chung giữa nhiều module.
import { compatibilityScore } from '@/lib/matching';
import type { OwnerProfile } from '@/lib/types';
import { fail } from './common/helpers';
import type { ApiFailure } from './common/types';
import type { ScoreBreakdown } from './discover/types';
import type { MatchRecord } from './matches/data';
import type { Match } from './matches/types';
import type { PlaydateRecord } from './playdates/data';
import type { Playdate } from './playdates/types';
import { ME_ID } from './profile/data';
import type { MyProfile, PublicProfile } from './profile/types';
import { store } from './store';

/** Chuyển sang model của src/lib để tái dùng đúng thuật toán chấm điểm. */
function toOwner(p: PublicProfile): OwnerProfile {
  return {
    id: p.id,
    displayName: p.displayName,
    city: p.city,
    bio: p.bio ?? undefined,
    interests: p.interests,
    pets: p.pets.map((pet) => ({
      id: pet.id,
      name: pet.name,
      species: pet.species,
      breed: pet.breed ?? undefined,
      ageYears: Math.floor(pet.ageMonths / 12),
      size: pet.size,
      energy: pet.energy,
    })),
  };
}

export function scoreFor(me: PublicProfile, other: PublicProfile): { score: number; breakdown: ScoreBreakdown } {
  const mySpecies = new Set(me.pets.map((p) => p.species));
  const myInterests = new Set(me.interests.map((i) => i.toLowerCase()));
  return {
    score: compatibilityScore(toOwner(me), toOwner(other)),
    breakdown: {
      sameSpecies: [...new Set(other.pets.map((p) => p.species))].filter((s) => mySpecies.has(s)),
      sharedInterests: other.interests.filter((i) => myInterests.has(i.toLowerCase())),
      sameCity: me.city.trim().toLowerCase() === other.city.trim().toLowerCase(),
    },
  };
}

export function requireMe(): MyProfile | ApiFailure {
  return store.me ?? fail('PROFILE_REQUIRED', 'Bạn cần hoàn tất hồ sơ trước khi dùng tính năng này.');
}

export function isFailure<T>(v: T | ApiFailure): v is ApiFailure {
  return typeof v === 'object' && v !== null && (v as { ok?: unknown }).ok === false;
}

export function findProfile(id: string): PublicProfile | undefined {
  return store.others.find((p) => p.id === id);
}

export function toPlaydate(rec: PlaydateRecord): Playdate {
  const match = store.matches.find((m) => m.id === rec.matchId);
  const partner = match ? findProfile(match.profileId) : undefined;
  const { cancelled, ...rest } = rec;
  const endsAt = new Date(rec.startsAt).getTime() + rec.durationMinutes * 60_000;
  return {
    ...structuredClone(rest),
    partner: partner
      ? { id: partner.id, displayName: partner.displayName, avatarUrl: partner.avatarUrl }
      : { id: 'own_unknown', displayName: 'Người dùng đã rời đi', avatarUrl: null },
    status: cancelled ? 'cancelled' : endsAt < Date.now() ? 'completed' : 'scheduled',
  };
}

/**
 * DTO của một match, hoặc `null` khi dữ liệu không đủ (hồ sơ đối phương đã mất, chưa có hồ sơ của mình).
 * Không throw: một bản ghi hỏng không được làm hỏng cả danh sách.
 */
export function toMatch(rec: MatchRecord): Match | null {
  const profile = findProfile(rec.profileId);
  if (!profile || !store.me) return null;
  const msgs = store.messages.filter((m) => m.matchId === rec.id);
  const last = msgs.reduce<(typeof msgs)[number] | null>((a, m) => (!a || m.createdAt > a.createdAt ? m : a), null);
  const next = store.playdates
    .filter((p) => p.matchId === rec.id)
    .map(toPlaydate)
    .filter((p) => p.status === 'scheduled' && new Date(p.startsAt).getTime() > Date.now())
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))[0];
  return {
    id: rec.id,
    profile: structuredClone(profile),
    score: scoreFor(store.me, profile).score,
    createdAt: rec.createdAt,
    lastMessage: last ? { text: last.text, senderId: last.senderId, createdAt: last.createdAt } : null,
    unreadCount: msgs.filter((m) => m.senderId !== ME_ID && m.readAt === null).length,
    nextPlaydate: next ? { id: next.id, startsAt: next.startsAt } : null,
  };
}
