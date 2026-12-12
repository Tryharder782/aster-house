import { test, expect } from '@playwright/test';

test('intro, tour, golden reflections and a cancellable floor reveal', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.setViewportSize({ width: 1366, height: 768 });
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const host = page.locator('.scene-canvas-host');
  const canvas = page.locator('canvas');
  await page.goto('/');
  await expect(page.locator('.scene-poster')).toHaveCount(0);
  await expect(canvas).toHaveAttribute('data-reflection', 'courtyard');
  await button('Skip introduction').click();
  await expect(host).toHaveAttribute('data-mode', 'orbit');
  const day = await canvas.screenshot();
  const probe = page.waitForResponse((r) => r.url().endsWith('/probe-golden.webp'));
  await button('View golden').click();
  expect((await probe).ok()).toBe(true);
  await expect(canvas).toHaveAttribute('data-reflection', 'courtyard');
  const gold = await canvas.screenshot();
  expect(gold.equals(day)).toBe(false);
  await page.screenshot({ path: 'artifacts/screenshots/golden-building.png' });
  await button('Play architectural tour').click();
  await expect(host).toHaveAttribute('data-mode', 'tour');
  const first = await canvas.screenshot();
  await page.waitForTimeout(640);
  expect((await canvas.screenshot()).equals(first)).toBe(false);
  await page.keyboard.press('Escape');
  await expect(host).toHaveAttribute('data-mode', 'orbit');
  await button('Select floor 8').click();
  await expect(host).toHaveAttribute('data-focus', 'F08');
  await button('Select floor 3').click();
  await expect(page).toHaveURL(/floor=F03/);
  await expect(host).not.toHaveAttribute('data-focus', /.+/);
  await expect(button('Select F03-U02 in 3D')).toBeVisible();
  await button('Select F03-U02 in 3D').click();
  await expect(page.getByTestId('unit-card')).toContainText('F03-U02');
  await expect(button('Select F03-U02 in 3D')).toBeInViewport({ ratio: 0.99 });
  await button('Back to building').first().click();
  await expect(button('View golden')).toHaveAttribute('aria-pressed', 'true');
  await expect(button('Skip introduction')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('walking, orbit restoration and fullscreen retain the apartment workflow', async ({
  page,
}) => {
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const canvas = page.locator('canvas');
  await expect(canvas).toHaveAttribute('data-reflection', 'courtyard');
  await expect(button('Skip introduction')).toHaveCount(0);
  await button('Play architectural tour').click();
  await page.getByRole('button', { name: /^Next ·/ }).click();
  await expect(button('View gate')).toHaveAttribute('aria-pressed', 'true');
  await button('End tour').click();
  await button('Enter fullscreen').click();
  await expect(button('Exit fullscreen')).toBeVisible();
  await button('Walk through courtyard').click();
  const first = await canvas.screenshot();
  await page.keyboard.down('w');
  await page.waitForTimeout(410);
  await page.keyboard.up('w');
  expect((await canvas.screenshot()).equals(first)).toBe(false);
  for (const name of ['Arrival', 'Promenade', 'Playground', 'Garden']) {
    await button('Walk to ' + name).click();
    await expect(button('Walk to ' + name)).toHaveAttribute('aria-pressed', 'true');
  }
  await page.screenshot({ path: 'artifacts/screenshots/foot-garden.png' });
  await button('Exit walk').click();
  await expect(page.locator('.scene-canvas-host')).toHaveAttribute('data-mode', 'orbit');
  await button('Exit fullscreen').click();
  await button('Select floor 3').click();
  await expect(page.locator('.scene-canvas-host')).not.toHaveAttribute('data-focus', /.+/);
  await button('Select F03-U02 in 3D').click();
  await expect(page.getByTestId('unit-card')).toBeVisible();
});

test('touch walk buttons, compact time controls and embedded fullscreen fallback', async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({
    baseURL,
    viewport: { width: 360, height: 800 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
  });
  const page = await context.newPage();
  await page.addInitScript(() =>
    Object.defineProperty(document, 'fullscreenEnabled', { value: false }),
  );
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  await page.goto('/');
  await expect(button('Explore The Sky Terrace')).toBeVisible();
  await button('View golden').tap();
  await button('Enter fullscreen').tap();
  await button('Walk through courtyard').tap();
  await button('Walk to Garden').tap();
  const first = await page.locator('canvas').screenshot();
  await button('Turn right').tap();
  expect((await page.locator('canvas').screenshot()).equals(first)).toBe(false);
  await button('Exit walk').tap();
  await button('Exit fullscreen').tap();
  await expect(button('Select floor 3')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  await context.close();
});
