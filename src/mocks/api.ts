// Hợp đồng đầy đủ của `window.pawmatch` (v1). Đặc tả: design/api/README.md
// Khi triển khai thật: thêm handler ở electron/main.cjs, expose ở electron/preload.cjs, rồi chuyển interface này sang src/lib/api.ts.
import type { AppInfo, AskAssistantInput, AssistantReply } from './assistant/types';
import type { MarkReadInput, MarkReadResult, Message, MessageQuery, OpenerSuggestions, SendMessageInput } from './chat/types';
import type { AppEvent } from './common/events';
import type { ApiCursorPage, ApiPage, ApiResult } from './common/types';
import type { Candidate, DeckQuery, DiscoverFilters, SwipeInput, SwipeResult, UndoResult } from './discover/types';
import type { Match, MatchListQuery, UnmatchResult } from './matches/types';
import type {
  ActivitySuggestions, CancelPlaydateInput, CreatePlaydateInput, Playdate, PlaydateQuery, UpdatePlaydateInput,
} from './playdates/types';
import type { AddPhotoResult, CreatePetInput, CreateProfileInput, MyProfile, Pet, UpdatePetInput, UpdateProfileInput } from './profile/types';

export interface PawMatchApiV1 {
  // profile
  getMe(): Promise<ApiResult<MyProfile | null>>;
  createMe(input: CreateProfileInput): Promise<ApiResult<MyProfile>>;
  updateMe(input: UpdateProfileInput): Promise<ApiResult<MyProfile>>;
  createPet(input: CreatePetInput): Promise<ApiResult<Pet>>;
  updatePet(petId: string, input: UpdatePetInput): Promise<ApiResult<Pet>>;
  deletePet(petId: string): Promise<ApiResult<{ petId: string }>>;
  addPetPhoto(petId: string): Promise<ApiResult<AddPhotoResult>>;
  // discover
  getDeck(query?: DeckQuery): Promise<ApiCursorPage<Candidate>>;
  getFilters(): Promise<ApiResult<DiscoverFilters>>;
  setFilters(input: DiscoverFilters): Promise<ApiResult<DiscoverFilters>>;
  swipe(input: SwipeInput): Promise<ApiResult<SwipeResult>>;
  undoSwipe(): Promise<ApiResult<UndoResult>>;
  // matches
  listMatches(query?: MatchListQuery): Promise<ApiPage<Match>>;
  getMatch(matchId: string): Promise<ApiResult<Match>>;
  unmatch(matchId: string): Promise<ApiResult<UnmatchResult>>;
  // chat
  listMessages(matchId: string, query?: MessageQuery): Promise<ApiCursorPage<Message>>;
  sendMessage(matchId: string, input: SendMessageInput): Promise<ApiResult<Message>>;
  markRead(matchId: string, input?: MarkReadInput): Promise<ApiResult<MarkReadResult>>;
  suggestOpeners(matchId: string): Promise<ApiResult<OpenerSuggestions>>;
  // playdates
  listPlaydates(query?: PlaydateQuery): Promise<ApiPage<Playdate>>;
  getPlaydate(playdateId: string): Promise<ApiResult<Playdate>>;
  createPlaydate(input: CreatePlaydateInput): Promise<ApiResult<Playdate>>;
  updatePlaydate(playdateId: string, input: UpdatePlaydateInput): Promise<ApiResult<Playdate>>;
  cancelPlaydate(playdateId: string, input?: CancelPlaydateInput): Promise<ApiResult<Playdate>>;
  suggestActivities(matchId: string): Promise<ApiResult<ActivitySuggestions>>;
  // assistant & app
  askAssistant(input: AskAssistantInput): Promise<ApiResult<AssistantReply>>;
  getAppInfo(): Promise<ApiResult<AppInfo>>;
  // events (main → renderer, kênh `app:event`)
  onEvent(listener: (event: AppEvent) => void): () => void;
}

type Method = Exclude<keyof PawMatchApiV1, 'onEvent'>;

/** Tên method → kênh IPC `ipcMain.handle` và route REST tương đương. */
export const CHANNELS: Record<Method, { ipc: string; rest: string }> = {
  getMe: { ipc: 'profile:get', rest: 'GET /api/v1/me' },
  createMe: { ipc: 'profile:create', rest: 'POST /api/v1/me' },
  updateMe: { ipc: 'profile:update', rest: 'PATCH /api/v1/me' },
  createPet: { ipc: 'pet:create', rest: 'POST /api/v1/me/pets' },
  updatePet: { ipc: 'pet:update', rest: 'PATCH /api/v1/me/pets/:petId' },
  deletePet: { ipc: 'pet:delete', rest: 'DELETE /api/v1/me/pets/:petId' },
  addPetPhoto: { ipc: 'pet:addPhoto', rest: 'POST /api/v1/me/pets/:petId/photos' },
  getDeck: { ipc: 'discover:deck', rest: 'GET /api/v1/discover/candidates' },
  getFilters: { ipc: 'discover:getFilters', rest: 'GET /api/v1/discover/filters' },
  setFilters: { ipc: 'discover:setFilters', rest: 'PUT /api/v1/discover/filters' },
  swipe: { ipc: 'discover:swipe', rest: 'POST /api/v1/discover/swipes' },
  undoSwipe: { ipc: 'discover:undo', rest: 'POST /api/v1/discover/swipes/undo' },
  listMatches: { ipc: 'match:list', rest: 'GET /api/v1/matches' },
  getMatch: { ipc: 'match:get', rest: 'GET /api/v1/matches/:matchId' },
  unmatch: { ipc: 'match:unmatch', rest: 'DELETE /api/v1/matches/:matchId' },
  listMessages: { ipc: 'chat:list', rest: 'GET /api/v1/matches/:matchId/messages' },
  sendMessage: { ipc: 'chat:send', rest: 'POST /api/v1/matches/:matchId/messages' },
  markRead: { ipc: 'chat:markRead', rest: 'POST /api/v1/matches/:matchId/messages/read' },
  suggestOpeners: { ipc: 'chat:openers', rest: 'POST /api/v1/matches/:matchId/openers' },
  listPlaydates: { ipc: 'playdate:list', rest: 'GET /api/v1/playdates' },
  getPlaydate: { ipc: 'playdate:get', rest: 'GET /api/v1/playdates/:playdateId' },
  createPlaydate: { ipc: 'playdate:create', rest: 'POST /api/v1/playdates' },
  updatePlaydate: { ipc: 'playdate:update', rest: 'PATCH /api/v1/playdates/:playdateId' },
  cancelPlaydate: { ipc: 'playdate:cancel', rest: 'POST /api/v1/playdates/:playdateId/cancel' },
  suggestActivities: { ipc: 'playdate:suggest', rest: 'POST /api/v1/playdates/suggestions' },
  askAssistant: { ipc: 'assistant:ask', rest: 'POST /api/v1/assistant/messages' },
  getAppInfo: { ipc: 'app:info', rest: 'GET /api/v1/app/info' },
};

export const EVENT_CHANNEL = 'app:event';
