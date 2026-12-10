import { createRequire } from 'node:module';
import { afterEach } from 'vitest';
import { mockApi } from '@/mocks';
import type { AskAssistantInput } from '@/mocks/assistant/types';

const require = createRequire(import.meta.url);
const { askAssistant, handleAsk, appInfo, createRateLimiter, offlineReply, aiModel } = require('../../electron/assistant.cjs');

const user = (content: string) => ({ role: 'user', content });
const unlimited = () => ({ tryAcquire: () => true });

afterEach(() => {
  delete process.env.PAWMATCH_AI_MODEL;
  vi.restoreAllMocks();
});

describe('PawPal assistant – lõi', () => {
  it('trả lời offline theo từ khoá', () => {
    expect(offlineReply('Làm sao để quẹt?')).toMatch(/Quẹt phải/);
    expect(offlineReply('blah')).toMatch(/Mình có thể giúp/);
  });

  it('dùng offline khi không có API key', async () => {
    delete process.env.ANTHROPIC_API_KEY;
    const res = await askAssistant([user('mẹo an toàn')]);
    expect(res.source).toBe('offline');
  });

  it('gọi Claude qua client được inject và bỏ tin nhắn assistant đứng đầu', async () => {
    const create = vi.fn().mockResolvedValue({ content: [{ type: 'text', text: 'Xin chào!' }] });
    const res = await askAssistant(
      [{ role: 'assistant', content: 'hi' }, user('chào')],
      { client: { messages: { create } } },
    );
    expect(res).toEqual({ reply: 'Xin chào!', source: 'claude' });
    expect(create.mock.calls[0][0].messages[0].role).toBe('user');
  });

  it('fallback offline khi API lỗi', async () => {
    const create = vi.fn().mockRejectedValue(new Error('network'));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = await askAssistant([user('match')], { client: { messages: { create } } });
    expect(res.source).toBe('offline');
  });

  it('đọc PAWMATCH_AI_MODEL lúc gọi (giá trị từ .env được nạp sau khi require vẫn có hiệu lực)', async () => {
    expect(aiModel()).toBe('claude-haiku-5-5');
    process.env.PAWMATCH_AI_MODEL = 'claude-sonnet-5-5';
    const create = vi.fn().mockResolvedValue({ content: [{ type: 'text', text: 'ok' }] });
    await askAssistant([user('chào')], { client: { messages: { create } } });
    expect(create.mock.calls[0][0].model).toBe('claude-sonnet-5-5');
  });
});

describe('PawPal – kênh assistant:ask (hợp đồng v1)', () => {
  it('nhận { messages } và trả envelope { ok, data }', async () => {
    delete process.env.ANTHROPIC_API_KEY;
    const res = await handleAsk({ messages: [user('làm sao để quẹt?')] }, { limiter: unlimited() });
    expect(res).toEqual({ ok: true, data: { reply: expect.stringMatching(/Quẹt phải/), source: 'offline' } });
  });

  it('body không phải object → BAD_REQUEST', async () => {
    for (const bad of [undefined, null, [user('hi')], 'hi']) {
      expect(await handleAsk(bad, { limiter: unlimited() })).toMatchObject({ ok: false, error: { code: 'BAD_REQUEST' } });
    }
  });

  it('kiểm tra messages theo đặc tả', async () => {
    const check = async (input: unknown) => {
      const res = await handleAsk(input, { limiter: unlimited() });
      expect(res.ok).toBe(false);
      return res.error.details;
    };
    expect(await check({ messages: [] })).toEqual([{ field: 'messages', issue: 'required' }]);
    expect(await check({ messages: Array.from({ length: 21 }, () => user('a')) })).toEqual([{ field: 'messages', issue: 'too_many' }]);
    expect(await check({ messages: [user('x'.repeat(2001))] })).toEqual([{ field: 'messages[0].content', issue: 'too_long' }]);
    expect(await check({ messages: [user('hi'), { role: 'assistant', content: 'chào' }] })).toEqual([{ field: 'messages[1].role', issue: 'invalid_value' }]);
    expect(await check({ messages: [null, user('hi')] })).toEqual([{ field: 'messages[0]', issue: 'invalid_format' }]);
  });

  it('quá 10 câu hỏi / phút → RATE_LIMITED, sau 1 phút hỏi lại được', async () => {
    let t = 0;
    const limiter = createRateLimiter({ now: () => t });
    for (let i = 0; i < 10; i++) {
      expect((await handleAsk({ messages: [user('hi')] }, { limiter })).ok).toBe(true);
    }
    expect(await handleAsk({ messages: [user('hi')] }, { limiter })).toMatchObject({ ok: false, error: { code: 'RATE_LIMITED' } });
    t = 60_000;
    expect((await handleAsk({ messages: [user('hi')] }, { limiter })).ok).toBe(true);
  });

  it('app:info trả envelope với version, aiEnabled, platform', () => {
    const res = appInfo('1.2.3');
    expect(res.ok).toBe(true);
    expect(res.data.version).toBe('1.2.3');
    expect(typeof res.data.aiEnabled).toBe('boolean');
    expect(['win32', 'darwin', 'linux']).toContain(res.data.platform);
  });
});

describe('PawPal – mock (dev:web) không crash với đầu vào sai', () => {
  it('askAssistant(undefined) → BAD_REQUEST, tin null → VALIDATION_ERROR', async () => {
    await expect(mockApi.askAssistant(undefined as unknown as AskAssistantInput)).resolves.toMatchObject({ ok: false, error: { code: 'BAD_REQUEST' } });
    const res = await mockApi.askAssistant({ messages: [null, user('hi')] } as unknown as AskAssistantInput);
    expect(res).toMatchObject({ ok: false, error: { code: 'VALIDATION_ERROR', details: [{ field: 'messages[0]', issue: 'invalid_format' }] } });
  });
});
