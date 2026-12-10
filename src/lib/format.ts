// Định dạng hiển thị dùng chung (Match, Tin nhắn, Hẹn đi chơi). Logic thuần – KHÔNG import React.
import type { MessagePreview } from '@/mocks/matches/types';
import type { Species } from '@/mocks/profile/types';

const SPECIES_ICON: Record<Species, string> = {
  dog: '🐶',
  cat: '🐱',
  rabbit: '🐰',
  bird: '🐦',
  other: '🐾',
};

/** Icon theo loài, dùng khi không có ảnh (design/api/README.md §3). Loài lạ → 🐾. */
export function speciesIcon(species: string): string {
  return SPECIES_ICON[species as Species] ?? '🐾';
}

/** Giờ Việt Nam: UTC+7, không có giờ mùa hè – tính trực tiếp, không phụ thuộc múi giờ của máy. */
const VN_OFFSET_MS = 7 * 3_600_000;
const WEEKDAYS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const pad = (n: number) => String(n).padStart(2, '0');

/** "T6, 12/12 · 06:00" theo giờ Việt Nam. Chuỗi thời gian hỏng → "". */
export function formatPlaydateTime(iso: string): string {
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return '';
  const v = new Date(t + VN_OFFSET_MS);
  return `${WEEKDAYS[v.getUTCDay()]}, ${pad(v.getUTCDate())}/${pad(v.getUTCMonth() + 1)} · ${pad(v.getUTCHours())}:${pad(v.getUTCMinutes())}`;
}

export const FIRST_MESSAGE_HINT = 'Gửi lời chào đầu tiên 👋';

/**
 * Dòng xem trước tin nhắn cuối trên thẻ match: gộp khoảng trắng, cắt còn `max` ký tự (không cắt đôi emoji),
 * thêm "Bạn: " nếu tin không phải của đối phương (`partnerId`). Chưa có tin → gợi ý gửi lời chào.
 */
export function messagePreview(last: MessagePreview | null, partnerId: string, max = 60): string {
  if (!last) return FIRST_MESSAGE_HINT;
  const chars = Array.from(last.text.replace(/\s+/g, ' ').trim());
  const text = chars.length > max ? `${chars.slice(0, max - 1).join('').trimEnd()}…` : chars.join('');
  return last.senderId === partnerId ? text : `Bạn: ${text}`;
}
