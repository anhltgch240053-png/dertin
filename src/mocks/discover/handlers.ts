// Mock cho design/api/discover.md
import { badInput, clone, delay, fail, ID_PATTERN, invalid, isPlainObject, newId, nowIso, ok, Validator } from '../common/helpers';
import { emit } from '../common/events';
import type { ApiCursorPage, ApiResult } from '../common/types';
import { findProfile, isFailure, requireMe, scoreFor, toMatch } from '../derive';
import { LIMITS, SPECIES, type MyProfile } from '../profile/types';
import { store } from '../store';
import { SWIPE_ACTIONS, type Candidate, type DeckQuery, type DiscoverFilters, type SwipeInput, type SwipeResult, type UndoResult } from './types';

/** Vị trí của một ứng viên trong thứ tự deck: điểm giảm dần, hoạt động gần nhất trước, rồi id tăng dần. */
type DeckKey = [score: number, lastActiveAt: string, profileId: string];

function keyOf(c: Candidate): DeckKey {
  return [c.score, c.profile.lastActiveAt, c.profile.id];
}

/** Âm = `a` đứng trước `b` trong deck. */
function compareKeys(a: DeckKey, b: DeckKey): number {
  return b[0] - a[0] || b[1].localeCompare(a[1]) || a[2].localeCompare(b[2]);
}

/**
 * Cursor = vị trí của ứng viên cuối trang trước (không phải offset). Nhờ vậy quẹt bớt người ở trang trước
 * không làm trang sau bỏ sót ai: trang sau là "mọi ứng viên còn lại đứng sau vị trí này".
 */
function encodeCursor(c: Candidate): string {
  return `k_${btoa(JSON.stringify(keyOf(c)))}`;
}

function decodeCursor(cursor: string): DeckKey | null {
  if (!cursor.startsWith('k_')) return null;
  try {
    const v: unknown = JSON.parse(atob(cursor.slice(2)));
    if (Array.isArray(v) && v.length === 3 && typeof v[0] === 'number' && typeof v[1] === 'string' && typeof v[2] === 'string') {
      return [v[0], v[1], v[2]];
    }
  } catch {
    // base64 / JSON hỏng → coi như cursor không hợp lệ
  }
  return null;
}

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
    .sort((a, b) => compareKeys(keyOf(a), keyOf(b)));
}

/** `discover:deck` – GET /discover/candidates?limit=&cursor= (lọc theo bộ lọc đã lưu). */
export async function getDeck(query: DeckQuery = {}): Promise<ApiCursorPage<Candidate>> {
  await delay();
  const me = requireMe();
  if (isFailure(me)) return me;
  if (!isPlainObject(query)) return badInput();
  const limit = query.limit ?? 10;
  const v = new Validator();
  v.int('limit', limit, 1, 30);
  let after: DeckKey | null = null;
  if (query.cursor !== undefined && query.cursor !== null) {
    after = typeof query.cursor === 'string' ? decodeCursor(query.cursor) : null;
    if (!after) return fail('BAD_REQUEST', 'Cursor không hợp lệ, hãy tải lại từ đầu.');
  }
  if (!v.valid) return invalid(v.issues);

  const all = deckFor(me);
  const rest = after ? all.filter((c) => compareKeys(keyOf(c), after) > 0) : all;
  const page = rest.slice(0, limit);
  const nextCursor = rest.length > page.length ? encodeCursor(page[page.length - 1]) : null;
  return { ok: true, data: clone(page), meta: { nextCursor, total: all.length } };
}

/** `discover:getFilters` – GET /discover/filters. */
export async function getFilters(): Promise<ApiResult<DiscoverFilters>> {
  await delay();
  return ok(clone(store.filters));
}

/** `discover:setFilters` – PUT /discover/filters (thay toàn bộ). */
export async function setFilters(input: DiscoverFilters): Promise<ApiResult<DiscoverFilters>> {
  await delay();
  if (!isPlainObject(input)) return badInput();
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
  if (!isPlainObject(input)) return badInput();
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

  // Match có thể đã bị "Bỏ match" trước đó: khi ấy không còn gì để xoá, removedMatchId = null.
  const matchId = last.matchId && store.matches.some((m) => m.id === last.matchId) ? last.matchId : null;
  if (matchId) {
    const hasActivity = store.messages.some((m) => m.matchId === matchId) || store.playdates.some((p) => p.matchId === matchId);
    if (hasActivity) {
      return fail('UNDO_NOT_ALLOWED', 'Hai bạn đã nhắn tin hoặc hẹn nhau nên không thể hoàn tác. Hãy dùng "Bỏ match" nếu muốn.');
    }
    store.matches = store.matches.filter((m) => m.id !== matchId);
  }
  store.swipes.pop();
  const publicSwipe = { id: last.id, targetProfileId: last.targetProfileId, action: last.action, createdAt: last.createdAt };
  return ok({ swipe: publicSwipe, removedMatchId: matchId });
}
