// Mock in-memory của toàn bộ PawMatch API v1 – dùng khi `npm run dev:web`, trong unit test và Storybook.
// Ví dụ:
//   import { mockApi, configureMocks, resetMockStore } from '@/mocks';
//   const res = await mockApi.getDeck({ limit: 5 });
//   if (res.ok) console.log(res.data, res.meta.nextCursor); else console.warn(res.error.code);
import type { PawMatchApiV1 } from '@/lib/contract';
import * as assistant from './assistant/handlers';
import * as chat from './chat/handlers';
import { onEvent } from './common/events';
import * as discover from './discover/handlers';
import * as matches from './matches/handlers';
import * as playdates from './playdates/handlers';
import * as profile from './profile/handlers';

export const mockApi: PawMatchApiV1 = {
  ...profile,
  ...discover,
  ...matches,
  ...chat,
  ...playdates,
  ...assistant,
  onEvent,
};

export { CHANNELS, EVENT_CHANNEL, type PawMatchApiV1 } from '@/lib/contract';
export { configureMocks } from './common/helpers';
export { clearListeners, type AppEvent } from './common/events';
export { HTTP_STATUS } from './common/types';
export { resetMockStore } from './store';
export { ME_ID } from './profile/data';
