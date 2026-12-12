import { test, expect } from '@playwright/test';

test('quality controls cap pixel ratio without replacing the canvas', async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({
    baseURL,
    viewport: { width: 1280, height: 900 },
    deviceScaleFactor: 2,
  });
  const page = await context.newPage();
  await page.goto('/');
  await expect(
    page.getByRole('button', { name: 'Explore The Sky Terrace', exact: true }),
  ).toBeVisible();
  const canvas = page.locator('canvas'),
    handle = (await canvas.elementHandle())!;
  const ratio = () =>
    canvas.evaluate((c) => (c as HTMLCanvasElement).width / c.getBoundingClientRect().width);
  await expect.poll(ratio).toBeCloseTo(1.6, 1);
  await page.getByRole('button', { name: 'Toggle low graphics quality', exact: true }).click();
  await expect.poll(ratio).toBeCloseTo(1, 1);
  expect(await handle.evaluate((c) => c.isConnected)).toBe(true);
  await page.getByRole('button', { name: 'Toggle low graphics quality', exact: true }).click();
  await expect.poll(ratio).toBeCloseTo(1.6, 1);
  await context.close();
});
