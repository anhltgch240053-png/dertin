import { useState, type FormEvent } from 'react';
import { api } from '@/lib/api';
import type { ChatMessage } from '@/lib/types';

const GREETING: ChatMessage = {
  role: 'assistant',
  content: 'Chào bạn! Mình là PawPal 🐾 – hỏi mình cách dùng app, mẹo chăm thú cưng hoặc gợi ý hoạt động nhé.',
};

/** Chatbot AI hỗ trợ người dùng. Logic gọi AI nằm ở electron/assistant.cjs. */
export function AssistantWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([GREETING]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);

  async function send(e: FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text || busy) return;
    const next: ChatMessage[] = [...messages, { role: 'user', content: text }];
    setMessages(next);
    setInput('');
    setBusy(true);
    try {
      const { reply } = await api.askAssistant(next.filter((m) => m !== GREETING));
      setMessages([...next, { role: 'assistant', content: reply }]);
    } catch {
      setMessages([...next, { role: 'assistant', content: 'Xin lỗi, mình đang gặp lỗi. Thử lại sau nhé.' }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {open && (
        <div className="card assistant-panel" role="dialog" aria-label="Trợ lý PawPal">
          <div className="assistant-log" aria-live="polite">
            {messages.map((m, i) => (
              <div key={i} className={`bubble bubble--${m.role === 'user' ? 'user' : 'bot'}`}>{m.content}</div>
            ))}
            {busy && <div className="bubble bubble--bot">Đang nghĩ…</div>}
          </div>
          <form className="assistant-form" onSubmit={send}>
            <input className="input" aria-label="Câu hỏi cho PawPal" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Hỏi PawPal…" />
            <button className="btn btn--primary" type="submit" disabled={busy}>Gửi</button>
          </form>
        </div>
      )}
      <button className="btn btn--secondary assistant-fab" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        {open ? 'Đóng' : '🐾 Hỏi PawPal'}
      </button>
    </>
  );
}
