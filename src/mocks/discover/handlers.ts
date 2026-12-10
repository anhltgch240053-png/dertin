// Mock cho design/api/discover.md
import { clone, delay, fail, ID_PATTERN, invalid, newId, nowIso, ok, Validator } from '../common/helpers';
import { emit } from '../common/events';
import type { ApiCursorPage, ApiResult } from '../common/types';
import { findProfile, isFailure, requireMe, scoreFor, toMatch } from '../derive';
import { LIMITS, SPECIES, type MyProfile } from '../profile/types';
import { store } from '../store';
import { SWIPE_ACTIONS, type Candidate, type DeckQuery, type DiscoverFilters, type SwipeInput, type SwipeResult, type UndoResult } from './types';

function deckFor(me: MyProfile): Candidate[] {
  const swiped = new Set(store.swipes.map((s) => s.targetProfileId));
  const f = store.filters;
  const wantedInterests = new Set(f.interests.map((i) => i.toLowerCase()));
  return store.others
    .filter((p) => !swiped.has(p.id))
    .filter((p) => f.species.length === 0 || p.pets.some((pet) => f.species.includes(pet.species)))
    .filter((p) => f.city === null || p.city.trim().toLowerCase() === f.city.trim().toLowerCase())
    .filter((p) => wantedInterests.size === 0 || p.interests.some((i) => wantedInterests.has(i.toLowerCase())))
    .map((p) => ({ profile: p, ...scoreFor(me, p) }))
    .filter((c) => c.score >= f.minScore)
    .sort((a, b) => b.score - a.score || b.profile.lastActiveAt.localeCompare(a.profile.lastActiveAt));
}

/** `discover:deck` – GET /discover/candidates?limit=&cursor= (lọc theo bộ lọc đã lưu). */
export async function getDeck(query: DeckQuery = {}): Promise<ApiCursorPage<Candidate>> {
  await delay();
  const me = requireMe();
  if (isFailure(me)) return me;
  const limit = query.limit ?? 10;
  const v = new Validator();
  v.int('limit', limit, 1, 30);
  const offset = query.cursor ? Number(/^off_(\d+)$/.exec(query.cursor)?.[1] ?? NaN) : 0;
  if (Number.isNaN(offset)) return fail('BAD_REQUEST', 'Cursor không hợp lệ, hãy tải lại từ đầu.');
  if (!v.valid) return invalid(v.issues);

  const all = deckFor(me);
  const page = all.slice(offset, offset + limit);
  const nextOffset = offset + page.length;
  return { ok: true, data: clone(page), meta: { nextCursor: nextOffset < all.length ? `off_${nextOffset}` : null, total: all.length } };
}

/** `discover:getFilters` – GET /discover/filters. */
export async function getFilters(): Promise<ApiResult<DiscoverFilters>> {
  await delay();
  return ok(clone(store.filters));
}

/** `discover:setFilters` – PUT /discover/filters (thay toàn bộ). */
export async function setFilters(input: DiscoverFilters): Promise<ApiResult<DiscoverFilters>> {
  await delay();
  const v = new Validator();
  v.stringList('species', input.species, { maxItems: SPECIES.length, maxLen: 10, allowed: SPECIES });
  v.string('city', input.city, { ...LIMITS.city, nullable: true });
  v.stringList('interests', input.interests, LIMITS.interests);
  v.int('minScore', input.minScore, 0, 100);
  if (!v.valid) return invalid(v.issues);

  store.filters = {
    species: [...new Set(input.species)],
    city: input.city?.trim() || null,
    interests: input.interests.map((i) => i.trim()),
    minScore: input.minScore,
  };
  return ok(clone(store.filters));
}

/** `discover:swipe` – POST /discover/swipes. */
export async function swipe(input: SwipeInput): Promise<ApiResult<SwipeResult>> {
  await delay();
  const me = requireMe();
  if (isFailure(me)) return me;
  const v = new Validator();
  v.string('targetProfileId', input.targetProfileId, { max: 40, pattern: ID_PATTERN });
  v.oneOf('action', input.action, SWIPE_ACTIONS);
  if (input.targetProfileId === me.id) v.add('targetProfileId', 'invalid_value');
  if (!v.valid) return invalid(v.issues);

  if (!findProfile(input.targetProfileId)) return fail('NOT_FOUND', 'Hồ sơ này không còn tồn tại.');
  if (store.swipes.some((s) => s.targetProfileId === input.targetProfileId)) {
    return fail('ALREADY_SWIPED', 'Bạn đã quẹt hồ sơ này rồi.');
  }

  const now = nowIso();
  let matchId: string | null = null;
  if (input.action === 'like' && store.likedMe.has(input.targetProfileId)) {
    matchId = newId('mat');
    store.matches.push({ id: matchId, profileId: input.targetProfileId, createdAt: now });
  }
  const publicSwipe = { id: newId('swp'), targetProfileId: input.targetProfileId, action: input.action, createdAt: now };
  store.swipes.push({ ...publicSwipe, matchId });

  const matchRecord = store.matches.find((m) => m.id === matchId);
  const match = matchRecord ? toMatch(matchRecord) : null;
  if (match) emit({ type: 'match:new', match });
  return ok({ swipe: publicSwipe, match, remaining: deckFor(me).length });
}

/** `discover:undo` – POST /discover/swipes/undo. Không giới hạn số bước. */
export async function undoSwipe(): Promise<ApiResult<UndoResult>> {
  await delay();
  const me = requireMe();
  if (isFailure(me)) return me;
  const last = store.swipes.at(-1);
  if (!last) return fail('NOTHING_TO_UNDO', 'Không còn lượt quẹt nào để hoàn tác.');

  if (last.matchId) {
    const matchId = last.matchId;
    const hasActivity = store.messages.some((m) => m.matchId === matchId) || store.playdates.some((p) => p.matchId === matchId);
    if (hasActivity) {
      return fail('UNDO_NOT_ALLOWED', 'Hai bạn đã nhắn tin hoặc hẹn nhau nên không thể hoàn tác. Hãy dùng "Bỏ match" nếu muốn.');
    }
    store.matches = store.matches.filter((m) => m.id !== matchId);
  }
  store.swipes.pop();
  const { matchId, ...publicSwipe } = last;
  return ok({ swipe: publicSwipe, removedMatchId: matchId });
}
