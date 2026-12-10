import { test, expect, _electron as electron } from '@playwright/test';

test('desktop app khởi động, điều hướng và chatbot trả lời', async () => {
  const app = await electron.launch({
    args: ['.', ...(process.env.CI || process.platform === 'linux' ? ['--no-sandbox'] : [])],
    env: { ...process.env, ANTHROPIC_API_KEY: '' },
  });
  const win = await app.firstWindow();
  await expect(win).toHaveTitle('PawMatch');
  await expect(win.getByRole('heading', { name: 'Khám phá' })).toBeVisible();

  await win.getByRole('button', { name: /Match$/ }).click();
  await expect(win.getByRole('heading', { level: 1, name: /^Match của bạn/ })).toBeVisible();
  await expect(win.getByRole('article', { name: 'Nguyễn Thu Lan' })).toBeVisible();
  await win.getByRole('button', { name: 'Nhắn tin với Nguyễn Thu Lan' }).click();
  await expect(win.getByRole('heading', { name: 'Tin nhắn' })).toBeVisible();

  await win.getByRole('button', { name: /Hỏi PawPal/ }).click();
  await win.getByLabel('Câu hỏi cho PawPal').fill('làm sao để quẹt?');
  await win.getByRole('button', { name: 'Gửi' }).click();
  await expect(win.getByText(/Quẹt phải/)).toBeVisible();

  await app.close();
});

test('cửa sổ được khoá: không mở cửa sổ mới, không điều hướng ra ngoài app, preload trả envelope v1', async () => {
  const app = await electron.launch({
    args: ['.', ...(process.env.CI || process.platform === 'linux' ? ['--no-sandbox'] : [])],
    env: { ...process.env, ANTHROPIC_API_KEY: '' },
  });
  const win = await app.firstWindow();
  await expect(win.getByRole('heading', { name: 'Khám phá' })).toBeVisible();
  const startUrl = win.url();

  const opened = await win.evaluate(() => window.open('https://example.com') === null);
  expect(opened).toBe(true);
  expect(app.windows()).toHaveLength(1);

  await win.evaluate(() => { window.location.href = 'https://example.com'; });
  await win.waitForTimeout(500);
  expect(win.url()).toBe(startUrl);

  const info = await win.evaluate(() => window.pawmatch?.getAppInfo?.());
  expect(info).toMatchObject({ ok: true, data: { version: expect.any(String), aiEnabled: false } });

  await app.close();
});
