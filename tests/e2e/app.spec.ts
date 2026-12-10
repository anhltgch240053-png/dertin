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
  await expect(win.getByRole('heading', { name: 'Match của bạn' })).toBeVisible();

  await win.getByRole('button', { name: /Hỏi PawPal/ }).click();
  await win.getByLabel('Câu hỏi cho PawPal').fill('làm sao để quẹt?');
  await win.getByRole('button', { name: 'Gửi' }).click();
  await expect(win.getByText(/Quẹt phải/)).toBeVisible();

  await app.close();
});
