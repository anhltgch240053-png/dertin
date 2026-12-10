import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { askAssistant, offlineReply } = require('../../electron/assistant.cjs');

describe('PawPal assistant', () => {
  it('trả lời offline theo từ khoá', () => {
    expect(offlineReply('Làm sao để quẹt?')).toMatch(/Quẹt phải/);
    expect(offlineReply('blah')).toMatch(/Mình có thể giúp/);
  });

  it('dùng offline khi không có API key', async () => {
    delete process.env.ANTHROPIC_API_KEY;
    const res = await askAssistant([{ role: 'user', content: 'mẹo an toàn' }]);
    expect(res.source).toBe('offline');
  });

  it('gọi Claude qua client được inject và bỏ tin nhắn assistant đứng đầu', async () => {
    const create = vi.fn().mockResolvedValue({ content: [{ type: 'text', text: 'Xin chào!' }] });
    const res = await askAssistant(
      [{ role: 'assistant', content: 'hi' }, { role: 'user', content: 'chào' }],
      { client: { messages: { create } } },
    );
    expect(res).toEqual({ reply: 'Xin chào!', source: 'claude' });
    expect(create.mock.calls[0][0].messages[0].role).toBe('user');
  });

  it('fallback offline khi API lỗi', async () => {
    const create = vi.fn().mockRejectedValue(new Error('network'));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = await askAssistant([{ role: 'user', content: 'match' }], { client: { messages: { create } } });
    expect(res.source).toBe('offline');
  });
});
