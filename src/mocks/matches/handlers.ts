// Mock cho design/api/matches.md
import { delay, fail, ID_PATTERN, invalid, normalizeText, ok, paginate, Validator } from '../common/helpers';
import type { ApiPage, ApiResult } from '../common/types';
import { isFailure, requireMe, toMatch, toPlaydate } from '../derive';
import { store } from '../store';
import type { Match, MatchListQuery, UnmatchResult } from './types';

const MATCH_NOT_FOUND = 'Không tìm thấy match này. Có thể hai bạn đã bỏ match.';

function lastActivity(m: Match): string {
  return m.lastMessage && m.lastMessage.createdAt > m.createdAt ? m.lastMessage.createdAt : m.createdAt;
}

/** `match:list` – GET /matches?query=&sort=&page=&pageSize= */
export async function listMatches(query: MatchListQuery = {}): Promise<ApiPage<Match>> {
  await delay();
  const me = requireMe();
  if (isFailure(me)) return me;
  const v = new Validator();
  v.string('query', query.query, { min: 0, max: 50, optional: true });
  v.oneOf('sort', query.sort, ['recent', 'score'] as const, true);
  if (!v.valid) return invalid(v.issues);

  const q = normalizeText(query.query ?? '');
  const items = store.matches
    .map(toMatch)
    .filter((m): m is Match => m !== null)
    .filter((m) => !q || [m.profile.displayName, ...m.profile.pets.map((p) => p.name)].some((s) => normalizeText(s).includes(q)))
    .sort((a, b) => (query.sort === 'score' ? b.score - a.score : 0) || lastActivity(b).localeCompare(lastActivity(a)));
  return paginate(items, query.page, query.pageSize);
}

/** `match:get` – GET /matches/:matchId */
export async function getMatch(matchId: string): Promise<ApiResult<Match>> {
  await delay();
  const me = requireMe();
  if (isFailure(me)) return me;
  const rec = ID_PATTERN.test(matchId) ? store.matches.find((m) => m.id === matchId) : undefined;
  const match = rec ? toMatch(rec) : null;
  return match ? ok(match) : fail('NOT_FOUND', MATCH_NOT_FOUND);
}

/**
 * `match:unmatch` – DELETE /matches/:matchId
 * Xoá match, toàn bộ tin nhắn và lịch hẹn của match. Trả về id các lịch sắp tới để renderer huỷ nhắc lịch.
 * Lượt swipe vẫn giữ, nên người này không xuất hiện lại trong Discover.
 */
export async function unmatch(matchId: string): Promise<ApiResult<UnmatchResult>> {
  await delay();
  const me = requireMe();
  if (isFailure(me)) return me;
  const rec = ID_PATTERN.test(matchId) ? store.matches.find((m) => m.id === matchId) : undefined;
  if (!rec) return fail('NOT_FOUND', MATCH_NOT_FOUND);

  const cancelledPlaydateIds = store.playdates
    .filter((p) => p.matchId === matchId)
    .map(toPlaydate)
    .filter((p) => p.status === 'scheduled')
    .map((p) => p.id);
  store.matches = store.matches.filter((m) => m.id !== matchId);
  store.messages = store.messages.filter((m) => m.matchId !== matchId);
  store.playdates = store.playdates.filter((p) => p.matchId !== matchId);
  return ok({ matchId, cancelledPlaydateIds });
}
