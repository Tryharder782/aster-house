import { test, expect } from '@playwright/test';
test('complex, playground and arrival views keep apartment selection usable', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(
    page.getByRole('button', { name: 'Explore The Sky Terrace', exact: true }),
  ).toBeVisible();
  await expect(page.locator('canvas')).toHaveAttribute('data-reflection', 'courtyard');
  await expect(page.locator('.scene-poster')).toHaveCount(0);
  // A program-link regression left the room geometry visible through missing
  // cladding. A successful raycast alone cannot distinguish that from a tower.
  const hero = await page.locator('canvas').screenshot();
  const stoneFraction = await page.evaluate(
    async (src) => {
      const frame = new Image();
      frame.src = src;
      await frame.decode();
      const sample = document.createElement('canvas');
      sample.width = sample.height = 96;
      const ctx = sample.getContext('2d')!;
      ctx.drawImage(
        frame,
        frame.width * 0.43,
        frame.height * 0.22,
        frame.width * 0.16,
        frame.height * 0.42,
        0,
        0,
        96,
        96,
      );
      const pixels = ctx.getImageData(0, 0, 96, 96).data;
      let warmStone = 0;
      for (let i = 0; i < pixels.length; i += 4) {
        if (pixels[i] > 130 && pixels[i] - pixels[i + 2] > 13) warmStone++;
      }
      return warmStone / (96 * 96);
    },
    'data:image/png;base64,' + hero.toString('base64'),
  );
  expect(stoneFraction).toBeGreaterThan(0.08);
  for (const preset of ['overview', 'playground', 'gate', 'building'] as const) {
    const button = page.getByRole('button', { name: `View ${preset}`, exact: true });
    await button.click();
    await expect(button).toHaveAttribute('aria-pressed', 'true');
    await page.screenshot({
      path: `artifacts/screenshots/complex-${preset}-desktop.png`,
      fullPage: true,
    });
    if (preset === 'playground') {
      const canvas = page.locator('canvas');
      const box = (await canvas.boundingBox())!;
      await page.mouse.move(box.x + box.width * 0.52, box.y + box.height * 0.55);
      await page.mouse.wheel(0, -1200);
      await page.evaluate(
        () =>
          new Promise<void>((done) =>
            requestAnimationFrame(() => requestAnimationFrame(() => done())),
          ),
      );
      await canvas.screenshot({ path: 'artifacts/screenshots/playground-stairs.png' });
    }
  }
  await page.getByRole('button', { name: 'Select floor 3', exact: true }).click();
  await page.getByRole('button', { name: 'Open apartment F03-U02', exact: true }).click();
  await expect(page.getByTestId('unit-card')).toContainText('F03-U02');
  expect(errors).toEqual([]);
});
test('complex camera controls remain reachable on a mobile viewport', async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({
    baseURL,
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
  });
  const page = await context.newPage();
  await page.goto('/');
  await expect(
    page.getByRole('button', { name: 'Explore The Sky Terrace', exact: true }),
  ).toBeVisible();
  for (const name of ['overview', 'building', 'garden', 'playground', 'gate', 'entry']) {
    const control = page.getByRole('button', { name: `View ${name}`, exact: true });
    await expect(control).toBeVisible();
    const box = (await control.boundingBox())!;
    expect(box.width).toBeGreaterThanOrEqual(44);
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(391);
    await control.tap();
    await expect(control).toHaveAttribute('aria-pressed', 'true');
  }
  await page.getByRole('button', { name: 'View playground', exact: true }).tap();
  await page.screenshot({
    path: 'artifacts/screenshots/complex-playground-mobile.png',
    fullPage: true,
  });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await context.close();
});
