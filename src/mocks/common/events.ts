import type { Match } from '../matches/types';
import type { Message } from '../chat/types';
import type { Playdate } from '../playdates/types';

/** Sự kiện main → renderer, kênh IPC `app:event`. Đặc tả: design/api/README.md#su-kien */
export type AppEvent =
  | { type: 'match:new'; match: Match }
  | { type: 'chat:message'; message: Message }
  | { type: 'playdate:reminder'; playdate: Playdate };

type Listener = (event: AppEvent) => void;
const listeners = new Set<Listener>();

/** Đăng ký nghe sự kiện. Trả về hàm huỷ đăng ký. */
export function onEvent(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function emit(event: AppEvent): void {
  listeners.forEach((l) => l(event));
}

export function clearListeners(): void {
  listeners.clear();
}
