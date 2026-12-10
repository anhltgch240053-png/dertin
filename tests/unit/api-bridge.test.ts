import { createRequire } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { api, CHANNELS, createApi, type PawMatchApiV1 } from '@/lib/api';
import { mockApi } from '@/mocks';

const require = createRequire(import.meta.url);
const { isAppUrl } = require('../../electron/security.cjs');

describe('api bridge (renderer)', () => {
  it('không có Electron → đủ 27 method của hợp đồng v1 + onEvent', () => {
    const methods = Object.keys(CHANNELS);
    expect(methods).toHaveLength(27);
    for (const m of methods) expect(typeof api[m as keyof PawMatchApiV1], m).toBe('function');
    expect(typeof api.onEvent).toBe('function');
  });

  it('có Electron → method Electron đã có dùng bản thật, còn lại dùng mock', async () => {
    const real = vi.fn().mockResolvedValue({ ok: true, data: { version: '9.9.9', aiEnabled: true, platform: 'win32' } });
    const bridged = createApi({ getAppInfo: real });
    const info = await bridged.getAppInfo();
    expect(real).toHaveBeenCalledOnce();
    expect(info.ok && info.data.platform).toBe('win32');
    expect(bridged.getDeck).toBe(mockApi.getDeck);
  });

  it('getAppInfo trên web báo platform = web', async () => {
    const info = await api.getAppInfo();
    expect(info.ok && info.data.platform).toBe('web');
  });
});

describe('electron/security.cjs – isAppUrl', () => {
  const indexHtml = path.resolve('dist', 'index.html');
  const prod = { devServerUrl: undefined, indexHtml };
  const dev = { devServerUrl: 'http://localhost:5173', indexHtml };

  it('bản build: chỉ cho đúng file dist/index.html', () => {
    expect(isAppUrl(pathToFileURL(indexHtml).href, prod)).toBe(true);
    expect(isAppUrl(`${pathToFileURL(indexHtml).href}#/chat`, prod)).toBe(true);
    expect(isAppUrl(pathToFileURL(path.resolve('package.json')).href, prod)).toBe(false);
    expect(isAppUrl('https://example.com', prod)).toBe(false);
  });

  it('dev: chỉ cho cùng origin với Vite', () => {
    expect(isAppUrl('http://localhost:5173/', dev)).toBe(true);
    expect(isAppUrl('http://localhost:5173/src/main.tsx?t=1', dev)).toBe(true);
    expect(isAppUrl('http://localhost:5174/', dev)).toBe(false);
    expect(isAppUrl('https://evil.example', dev)).toBe(false);
  });

  it('URL hỏng → false', () => {
    expect(isAppUrl('not a url', prod)).toBe(false);
    expect(isAppUrl('', dev)).toBe(false);
  });
});
