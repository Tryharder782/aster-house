import { test, expect } from '@playwright/test';

test('day/evening changes the rendered scene and retains the apartment workflow', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(
    page.getByRole('button', { name: 'Explore The Sky Terrace', exact: true }),
  ).toBeVisible();
  const canvas = page.locator('canvas');
  await canvas.evaluate((element) => element.setAttribute('data-retained-canvas', 'true'));
  await expect(canvas).toHaveAttribute('data-reflection', 'courtyard');
  const originalUrl = page.url();
  const day = await canvas.screenshot({ path: 'artifacts/screenshots/day-render.png' });
  await page.getByRole('button', { name: 'View evening', exact: true }).click();
  await expect(page.getByRole('button', { name: 'View evening', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(canvas).toHaveAttribute('data-reflection', 'courtyard');
  const evening = await canvas.screenshot({ path: 'artifacts/screenshots/evening-render.png' });
  expect(evening.equals(day)).toBe(false);
  expect(page.url()).toBe(originalUrl);
  await expect(canvas).toHaveAttribute('data-retained-canvas', 'true');
  await page.screenshot({
    path: 'artifacts/screenshots/evening-complex-desktop.png',
    fullPage: true,
  });
  const quality = page.getByRole('button', { name: 'Toggle low graphics quality', exact: true });
  await quality.click();
  await expect(quality).toHaveAttribute('aria-pressed', 'true');
  await expect(canvas).toHaveAttribute('data-reflection', 'sky');
  await expect(canvas).toHaveAttribute('data-retained-canvas', 'true');
  await quality.click();
  await expect(quality).toHaveAttribute('aria-pressed', 'false');
  await expect(canvas).toHaveAttribute('data-reflection', 'courtyard');
  for (const preset of ['garden', 'gate', 'entry']) {
    await page.getByRole('button', { name: `View ${preset}`, exact: true }).click();
    await page.screenshot({
      path: `artifacts/screenshots/evening-${preset}-desktop.png`,
      fullPage: true,
    });
  }
  await page.getByRole('button', { name: 'Select floor 3', exact: true }).click();
  await page.getByRole('button', { name: 'Open apartment F03-U02', exact: true }).click();
  await expect(page.getByTestId('unit-card')).toContainText('F03-U02');
  await expect(page.getByRole('group', { name: 'Time of day' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Back to building', exact: true }).click();
  await expect(page.getByRole('button', { name: 'View evening', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page.getByRole('button', { name: 'View day', exact: true }).click();
  await expect(page.getByRole('button', { name: 'View day', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  expect(errors).toEqual([]);
});

test('evening controls work with touch at 360 and 390 pixels', async ({ browser, baseURL }) => {
  for (const width of [360, 390]) {
    const context = await browser.newContext({
      baseURL,
      viewport: { width, height: 844 },
      isMobile: true,
      hasTouch: true,
      reducedMotion: 'reduce',
    });
    const page = await context.newPage();
    await page.goto('/');
    await expect(
      page.getByRole('button', { name: 'Explore The Sky Terrace', exact: true }),
    ).toBeVisible();
    for (const name of ['evening', 'day', 'evening']) {
      const button = page.getByRole('button', { name: `View ${name}`, exact: true });
      const box = (await button.boundingBox())!;
      expect(box.width).toBeGreaterThanOrEqual(44);
      expect(box.height).toBeGreaterThanOrEqual(44);
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(width);
      await button.tap();
      await expect(button).toHaveAttribute('aria-pressed', 'true');
    }
    await page.getByRole('button', { name: 'View gate', exact: true }).tap();
    const canvasBox = (await page.locator('canvas').boundingBox())!;
    for (const marker of await page.locator('.scene-marker-anchor button:visible').all()) {
      const bounds = (await marker.boundingBox())!;
      expect(bounds.y + bounds.height / 2).toBeGreaterThanOrEqual(canvasBox.y);
      expect(bounds.y + bounds.height / 2).toBeLessThanOrEqual(canvasBox.y + canvasBox.height);
    }
    await page.screenshot({
      path: `artifacts/screenshots/evening-gate-mobile-${width}.png`,
      fullPage: true,
    });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await context.close();
  }
});
