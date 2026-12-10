// Chatbot PawPal. Có ANTHROPIC_API_KEY → gọi Claude; không có → trả lời offline theo từ khoá
// (để app & test chạy được mà không cần key).
// Hợp đồng IPC v1 (design/api/assistant.md): `assistant:ask` nhận { messages } và trả { ok, data | error }.
const SYSTEM_PROMPT = `Bạn là PawPal, trợ lý trong app PawMatch – app quẹt để kết nối những người nuôi thú cưng
và hẹn nhau cùng đi chơi. Trả lời ngắn gọn bằng tiếng Việt, thân thiện. Bạn giúp: cách dùng app
(quẹt phải = thích, quẹt trái = bỏ qua, match khi cả hai thích), gợi ý hoạt động theo loài thú cưng,
mẹo an toàn khi gặp người lạ (gặp nơi công cộng, kiểm tra tiêm phòng). Không chẩn đoán bệnh – khuyên đi bác sĩ thú y.`;

const DEFAULT_MODEL = 'claude-haiku-5-5';

/** Đọc lúc gọi (không phải lúc require) để giá trị trong .env luôn có hiệu lực. */
function aiModel() {
  return process.env.PAWMATCH_AI_MODEL || DEFAULT_MODEL;
}

/** Giới hạn giống src/mocks/assistant/handlers.ts. */
const LIMITS = { maxMessages: 20, maxChars: 2000, perMinute: 10 };

const OFFLINE_RULES = [
  { keys: ['quẹt', 'swipe', 'like', 'thích'], reply: 'Quẹt phải (hoặc phím →) để thích, quẹt trái (←) để bỏ qua. Khi cả hai cùng thích nhau thì sẽ match 💞' },
  { keys: ['match'], reply: 'Match xuất hiện ở mục 💞 Match. Từ đó bạn có thể nhắn tin hoặc tạo lịch hẹn đi chơi.' },
  { keys: ['hẹn', 'lịch', 'đi chơi', 'playdate'], reply: 'Vào 📅 Hẹn đi chơi, chọn match, hoạt động, địa điểm và giờ. Nhớ chọn nơi công cộng nhé!' },
  { keys: ['an toàn', 'safe', 'lạ'], reply: 'Mẹo an toàn: gặp ở nơi công cộng, báo người thân, kiểm tra sổ tiêm phòng của các bé trước khi cho chơi chung.' },
  { keys: ['chó', 'dog', 'cún'], reply: 'Với cún: đi dạo công viên, chạy bộ buổi sáng, cafe thú cưng hoặc lớp huấn luyện nhóm đều rất hợp 🐶' },
  { keys: ['mèo', 'cat'], reply: 'Mèo thích không gian yên tĩnh: cafe mèo, gặp tại nhà hoặc buổi trao đổi kinh nghiệm chăm mèo 🐱' },
  { keys: ['bệnh', 'ốm', 'sick'], reply: 'Mình không chẩn đoán bệnh được – bạn nên đưa bé đến bác sĩ thú y sớm nhé.' },
];

function offlineReply(text) {
  const t = String(text || '').toLowerCase();
  const rule = OFFLINE_RULES.find((r) => r.keys.some((k) => t.includes(k)));
  return rule ? rule.reply : 'Mình có thể giúp về: cách quẹt & match, hẹn đi chơi, mẹo an toàn, gợi ý hoạt động cho chó/mèo. Bạn hỏi cụ thể hơn nhé!';
}

function isAiEnabled() {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

/** Lõi: nhận mảng tin đã hợp lệ, trả { reply, source }. Không bao giờ throw. */
async function askAssistant(messages, { client } = {}) {
  const history = (Array.isArray(messages) ? messages : [])
    .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .slice(-LIMITS.maxMessages);
  const last = [...history].reverse().find((m) => m.role === 'user');
  if (!last) return { reply: offlineReply(''), source: 'offline' };

  if (!client && !isAiEnabled()) return { reply: offlineReply(last.content), source: 'offline' };

  try {
    const anthropic = client || new (require('@anthropic-ai/sdk').default)();
    // API yêu cầu tin nhắn đầu tiên là của user
    const firstUser = history.findIndex((m) => m.role === 'user');
    const res = await anthropic.messages.create({
      model: aiModel(),
      max_tokens: 512,
      system: SYSTEM_PROMPT,
      messages: history.slice(firstUser),
    });
    const reply = res.content.filter((b) => b.type === 'text').map((b) => b.text).join('\n').trim();
    return { reply: reply || offlineReply(last.content), source: 'claude' };
  } catch (err) {
    console.error('[assistant] Claude API error:', err?.message);
    return { reply: offlineReply(last.content), source: 'offline' };
  }
}

// ---------- Envelope { ok, data | error } ----------
function ok(data) {
  return { ok: true, data };
}

function fail(code, message, details) {
  return { ok: false, error: details && details.length > 0 ? { code, message, details } : { code, message } };
}

function isPlainObject(v) {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/** Kiểm tra { messages } theo design/api/assistant.md. Trả về danh sách lỗi theo field (rỗng = hợp lệ). */
function validateAskInput(input) {
  const issues = [];
  const messages = input.messages;
  if (!Array.isArray(messages) || messages.length === 0) {
    issues.push({ field: 'messages', issue: 'required' });
    return issues;
  }
  if (messages.length > LIMITS.maxMessages) {
    issues.push({ field: 'messages', issue: 'too_many' });
    return issues;
  }
  messages.forEach((m, i) => {
    if (!isPlainObject(m)) {
      issues.push({ field: `messages[${i}]`, issue: 'invalid_format' });
      return;
    }
    if (m.role !== 'user' && m.role !== 'assistant') issues.push({ field: `messages[${i}].role`, issue: 'invalid_value' });
    if (typeof m.content !== 'string') issues.push({ field: `messages[${i}].content`, issue: m.content === undefined ? 'required' : 'invalid_format' });
    else if (m.content.trim().length === 0) issues.push({ field: `messages[${i}].content`, issue: 'required' });
    else if (m.content.trim().length > LIMITS.maxChars) issues.push({ field: `messages[${i}].content`, issue: 'too_long' });
  });
  const last = messages[messages.length - 1];
  if (isPlainObject(last) && last.role !== 'user' && !issues.some((x) => x.field === `messages[${messages.length - 1}].role`)) {
    issues.push({ field: `messages[${messages.length - 1}].role`, issue: 'invalid_value' });
  }
  return issues;
}

/** Cửa sổ trượt: tối đa `limit` lần gọi trong `windowMs`. `now` để test thay đồng hồ. */
function createRateLimiter({ limit = LIMITS.perMinute, windowMs = 60_000, now = () => Date.now() } = {}) {
  let calls = [];
  return {
    tryAcquire() {
      const t = now();
      calls = calls.filter((c) => t - c < windowMs);
      if (calls.length >= limit) return false;
      calls.push(t);
      return true;
    },
  };
}

const defaultLimiter = createRateLimiter();

/** Handler cho kênh `assistant:ask` (v1). Không bao giờ throw / reject. */
async function handleAsk(input, { client, limiter = defaultLimiter } = {}) {
  if (!isPlainObject(input)) return fail('BAD_REQUEST', 'Dữ liệu gửi lên không hợp lệ.');
  const issues = validateAskInput(input);
  if (issues.length > 0) return fail('VALIDATION_ERROR', 'Dữ liệu chưa hợp lệ, vui lòng kiểm tra lại.', issues);
  if (!limiter.tryAcquire()) return fail('RATE_LIMITED', 'Bạn hỏi PawPal hơi nhanh, chờ một chút rồi thử lại nhé.');
  const messages = input.messages.map((m) => ({ role: m.role, content: m.content.trim() }));
  return ok(await askAssistant(messages, { client }));
}

const PLATFORMS = ['win32', 'darwin', 'linux'];

/** Handler cho kênh `app:info` (v1). */
function appInfo(version) {
  const platform = PLATFORMS.includes(process.platform) ? process.platform : 'linux';
  return ok({ version, aiEnabled: isAiEnabled(), platform });
}

module.exports = { askAssistant, handleAsk, appInfo, createRateLimiter, offlineReply, isAiEnabled, aiModel, SYSTEM_PROMPT, LIMITS };
