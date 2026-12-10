// Chatbot PawPal. Có ANTHROPIC_API_KEY → gọi Claude; không có → trả lời offline theo từ khoá
// (để app & test chạy được mà không cần key).
const SYSTEM_PROMPT = `Bạn là PawPal, trợ lý trong app PawMatch – app quẹt để kết nối những người nuôi thú cưng
và hẹn nhau cùng đi chơi. Trả lời ngắn gọn bằng tiếng Việt, thân thiện. Bạn giúp: cách dùng app
(quẹt phải = thích, quẹt trái = bỏ qua, match khi cả hai thích), gợi ý hoạt động theo loài thú cưng,
mẹo an toàn khi gặp người lạ (gặp nơi công cộng, kiểm tra tiêm phòng). Không chẩn đoán bệnh – khuyên đi bác sĩ thú y.`;

const MODEL = process.env.PAWMATCH_AI_MODEL || 'claude-haiku-5-5';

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

async function askAssistant(messages, { client } = {}) {
  const history = (Array.isArray(messages) ? messages : [])
    .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .slice(-20);
  const last = [...history].reverse().find((m) => m.role === 'user');
  if (!last) return { reply: offlineReply(''), source: 'offline' };

  if (!client && !isAiEnabled()) return { reply: offlineReply(last.content), source: 'offline' };

  try {
    const anthropic = client || new (require('@anthropic-ai/sdk').default)();
    // API yêu cầu tin nhắn đầu tiên là của user
    const firstUser = history.findIndex((m) => m.role === 'user');
    const res = await anthropic.messages.create({
      model: MODEL,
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

module.exports = { askAssistant, offlineReply, isAiEnabled, SYSTEM_PROMPT };
