// Mock cho design/api/chat.md
import { clone, delay, fail, ID_PATTERN, invalid, mockConfig, newId, nowIso, ok, Validator } from '../common/helpers';
import { emit } from '../common/events';
import type { ApiCursorPage, ApiFailure, ApiResult } from '../common/types';
import { findProfile, isFailure, requireMe } from '../derive';
import type { MatchRecord } from '../matches/data';
import { ME_ID } from '../profile/data';
import { store, storeGeneration } from '../store';
import { AUTO_REPLIES } from './data';
import { MESSAGE_LIMITS, type MarkReadInput, type MarkReadResult, type Message, type MessageQuery, type OpenerSuggestions, type SendMessageInput } from './types';

function requireMatch(matchId: string): MatchRecord | ApiFailure {
  const me = requireMe();
  if (isFailure(me)) return me;
  const rec = ID_PATTERN.test(matchId) ? store.matches.find((m) => m.id === matchId) : undefined;
  return rec ?? fail('NOT_FOUND', 'Không tìm thấy cuộc trò chuyện. Có thể hai bạn đã bỏ match.');
}

function messagesOf(matchId: string): Message[] {
  return store.messages.filter((m) => m.matchId === matchId).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

/**
 * `chat:list` – GET /matches/:matchId/messages?before=&limit=
 * Trả về tin mới nhất trước tiên theo trang, nhưng TRONG trang sắp xếp cũ → mới để hiển thị thẳng.
 */
export async function listMessages(matchId: string, query: MessageQuery = {}): Promise<ApiCursorPage<Message>> {
  await delay();
  const match = requireMatch(matchId);
  if (isFailure(match)) return match;
  const limit = query.limit ?? 30;
  const v = new Validator();
  v.int('limit', limit, MESSAGE_LIMITS.pageLimit.min, MESSAGE_LIMITS.pageLimit.max);
  if (!v.valid) return invalid(v.issues);

  const all = messagesOf(matchId);
  let end = all.length;
  if (query.before) {
    end = all.findIndex((m) => m.id === query.before);
    if (end === -1) return fail('BAD_REQUEST', 'Cursor không hợp lệ, hãy tải lại cuộc trò chuyện.');
  }
  const start = Math.max(0, end - limit);
  const page = all.slice(start, end);
  return { ok: true, data: clone(page), meta: { nextCursor: start > 0 ? page[0].id : null, total: all.length } };
}

function scheduleAutoReply(match: MatchRecord): void {
  if (!mockConfig().autoReply) return;
  const generation = storeGeneration();
  setTimeout(() => {
    // Store đã bị reset trong lúc chờ → tin này thuộc phiên cũ, bỏ qua.
    if (storeGeneration() !== generation) return;
    if (!store.matches.some((m) => m.id === match.id)) return;
    const reply: Message = {
      id: newId('msg'),
      matchId: match.id,
      senderId: match.profileId,
      text: AUTO_REPLIES[Math.floor(Math.random() * AUTO_REPLIES.length)],
      createdAt: nowIso(),
      readAt: null,
      clientId: null,
    };
    store.messages.push(reply);
    emit({ type: 'chat:message', message: clone(reply) });
  }, 1500);
}

/** `chat:send` – POST /matches/:matchId/messages. Gửi lại cùng `clientId` → trả về tin cũ, không tạo bản sao. */
export async function sendMessage(matchId: string, input: SendMessageInput): Promise<ApiResult<Message>> {
  await delay();
  const match = requireMatch(matchId);
  if (isFailure(match)) return match;
  const v = new Validator();
  v.string('text', input.text, MESSAGE_LIMITS.text);
  v.string('clientId', input.clientId, MESSAGE_LIMITS.clientId);
  if (!v.valid) return invalid(v.issues);

  const existing = store.messages.find((m) => m.matchId === matchId && m.clientId === input.clientId);
  if (existing) return ok(clone(existing));

  const message: Message = {
    id: newId('msg'),
    matchId,
    senderId: ME_ID,
    text: input.text.trim(),
    createdAt: nowIso(),
    readAt: null,
    clientId: input.clientId,
  };
  store.messages.push(message);
  scheduleAutoReply(match);
  return ok(clone(message));
}

/** `chat:markRead` – POST /matches/:matchId/messages/read */
export async function markRead(matchId: string, input: MarkReadInput = {}): Promise<ApiResult<MarkReadResult>> {
  await delay();
  const match = requireMatch(matchId);
  if (isFailure(match)) return match;
  const all = messagesOf(matchId);
  let upTo = all.at(-1)?.createdAt ?? '';
  if (input.upToMessageId !== undefined) {
    const target = all.find((m) => m.id === input.upToMessageId);
    if (!target) return invalid([{ field: 'upToMessageId', issue: 'invalid_value' }]);
    upTo = target.createdAt;
  }
  const now = nowIso();
  all.forEach((m) => {
    if (m.senderId !== ME_ID && m.readAt === null && m.createdAt <= upTo) m.readAt = now;
  });
  return ok({ matchId, unreadCount: all.filter((m) => m.senderId !== ME_ID && m.readAt === null).length });
}

/** `chat:openers` – POST /matches/:matchId/openers. Bản thật gọi Claude ở main process; mock trả lời offline. */
export async function suggestOpeners(matchId: string): Promise<ApiResult<OpenerSuggestions>> {
  await delay();
  const match = requireMatch(matchId);
  if (isFailure(match)) return match;
  const other = findProfile(match.profileId);
  const name = other?.displayName ?? 'bạn';
  const pet = other?.pets[0];
  const interest = other?.interests[0];
  const suggestions = [
    pet ? `Chào ${name}! ${pet.name} nhìn đáng yêu quá, bé được mấy tuổi rồi?` : `Chào ${name}! Rất vui được match với bạn 🐾`,
    interest ? `Mình thấy bạn cũng thích ${interest}, cuối tuần này bạn có định đi không?` : 'Bạn hay dắt bé đi chơi ở đâu vậy?',
    'Bé nhà bạn có thân thiện với thú cưng khác không? Mình muốn rủ hai bé gặp nhau một buổi.',
  ];
  return ok({ suggestions, source: 'offline' });
}
