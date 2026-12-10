// Trạng thái in-memory dùng chung cho mọi handler mock. Không lưu xuống đĩa.
import { seedMessages } from './chat/data';
import type { Message } from './chat/types';
import { DEFAULT_FILTERS, seedSwipes, type SwipeRecord } from './discover/data';
import type { DiscoverFilters } from './discover/types';
import { seedMatches, type MatchRecord } from './matches/data';
import { seedPlaydates, type PlaydateRecord } from './playdates/data';
import { SEED_LIKED_ME, seedMe, seedOthers } from './profile/data';
import type { MyProfile, PublicProfile } from './profile/types';

export interface MockState {
  me: MyProfile | null;
  others: PublicProfile[];
  likedMe: Set<string>;
  swipes: SwipeRecord[];
  matches: MatchRecord[];
  messages: Message[];
  playdates: PlaydateRecord[];
  filters: DiscoverFilters;
}

function createState(onboarded: boolean): MockState {
  return {
    me: onboarded ? seedMe() : null,
    others: seedOthers(),
    likedMe: new Set(SEED_LIKED_ME),
    swipes: onboarded ? seedSwipes() : [],
    matches: onboarded ? seedMatches() : [],
    messages: onboarded ? seedMessages() : [],
    playdates: onboarded ? seedPlaydates() : [],
    filters: { ...DEFAULT_FILTERS },
  };
}

export const store: MockState = createState(true);

/**
 * Đưa dữ liệu về trạng thái ban đầu.
 * `onboarded: false` = người dùng mới mở app lần đầu (chưa có hồ sơ, chưa có match) – dùng để thử luồng onboarding.
 */
export function resetMockStore(opts: { onboarded?: boolean } = {}): void {
  Object.assign(store, createState(opts.onboarded ?? true));
}
