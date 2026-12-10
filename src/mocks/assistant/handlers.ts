// Mock cho design/api/assistant.md – trả lời offline giống electron/assistant.cjs khi không có API key.
import { badInput, delay, invalid, isPlainObject, ok, Validator } from '../common/helpers';
import type { ApiResult } from '../common/types';
import type { AppInfo, AskAssistantInput, AssistantReply } from './types';

const RULES: { keys: string[]; reply: string }[] = [
  { keys: ['quẹt', 'swipe', 'like', 'thích'], reply: 'Quẹt phải (hoặc phím →) để thích, quẹt trái (←) để bỏ qua. Khi cả hai cùng thích nhau thì sẽ match 💞' },
  { keys: ['match'], reply: 'Match xuất hiện ở mục 💞 Match. Từ đó bạn có thể nhắn tin hoặc tạo lịch hẹn đi chơi.' },
  { keys: ['hẹn', 'lịch', 'đi chơi', 'playdate'], reply: 'Vào 📅 Hẹn đi chơi, chọn match, hoạt động, địa điểm và giờ. Nhớ chọn nơi công cộng nhé!' },
  { keys: ['an toàn', 'safe', 'lạ'], reply: 'Mẹo an toàn: gặp ở nơi công cộng, báo người thân, kiểm tra sổ tiêm phòng của các bé trước khi cho chơi chung.' },
  { keys: ['bệnh', 'ốm', 'sick'], reply: 'Mình không chẩn đoán bệnh được – bạn nên đưa bé đến bác sĩ thú y sớm nhé.' },
];
const FALLBACK = 'Mình có thể giúp về: cách quẹt & match, hẹn đi chơi, mẹo an toàn, gợi ý hoạt động cho chó/mèo. Bạn hỏi cụ thể hơn nhé!';

/** `assistant:ask` – POST /assistant/messages */
export async function askAssistant(input: AskAssistantInput): Promise<ApiResult<AssistantReply>> {
  await delay();
  if (!isPlainObject(input)) return badInput();
  const v = new Validator();
  const messages = input.messages;
  if (!Array.isArray(messages) || messages.length === 0) v.add('messages', 'required');
  else if (messages.length > 20) v.add('messages', 'too_many');
  else {
    messages.forEach((m, i) => {
      if (!isPlainObject(m)) return v.add(`messages[${i}]`, 'invalid_format');
      v.oneOf(`messages[${i}].role`, m.role, ['user', 'assistant'] as const);
      v.string(`messages[${i}].content`, m.content, { max: 2000 });
    });
    const last = messages[messages.length - 1];
    if (isPlainObject(last) && last.role !== 'user' && !v.issues.some((x) => x.field === `messages[${messages.length - 1}].role`)) {
      v.add(`messages[${messages.length - 1}].role`, 'invalid_value');
    }
  }
  if (!v.valid) return invalid(v.issues);

  const text = messages[messages.length - 1].content.toLowerCase();
  const rule = RULES.find((r) => r.keys.some((k) => text.includes(k)));
  return ok({ reply: rule?.reply ?? FALLBACK, source: 'offline' });
}

/** `app:info` – GET /app/info */
export async function getAppInfo(): Promise<ApiResult<AppInfo>> {
  await delay();
  return ok({ version: '1.0.0-mock', aiEnabled: false, platform: 'web' });
}
