import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
mkdirSync('artifacts/screenshots', { recursive: true });

test('visual checkpoints and responsive viewport QA', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await expect(page.locator('canvas')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Explore The Sky Terrace' })).toBeVisible();
  await page.getByRole('button', { name: 'Select floor 3', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Select F03-U02 in 3D' })).toBeVisible();
  // Reduced motion makes visual captures deterministic and is an acceptance requirement.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.getByRole('button', { name: 'Back to building', exact: true }).first().click();
  await expect(page.getByRole('button', { name: 'Explore The Sky Terrace' })).toBeVisible();
  await page.screenshot({ path: 'artifacts/screenshots/overview-desktop.png', fullPage: true });
  await page.getByRole('button', { name: 'Select floor 3', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Select F03-U02 in 3D' })).toBeVisible();
  await page.screenshot({ path: 'artifacts/screenshots/floor-desktop.png', fullPage: true });
  await page.getByRole('button', { name: 'Open apartment F03-U02', exact: true }).click();
  await expect(page.getByTestId('unit-card')).toBeVisible();
  await page.screenshot({ path: 'artifacts/screenshots/unit-desktop.png', fullPage: true });
  for (const width of [1440, 1280, 768, 390, 360]) {
    await page.setViewportSize({ width, height: width < 650 ? 844 : 1000 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await expect(page.getByRole('button', { name: 'Select floor 3', exact: true })).toBeVisible();
    await expect(page.getByTestId('unit-card')).toBeVisible();
    if (width === 390)
      await page.screenshot({ path: 'artifacts/screenshots/unit-mobile.png', fullPage: true });
    if (width === 768)
      await page.screenshot({ path: 'artifacts/screenshots/unit-tablet.png', fullPage: true });
  }
  await page.setViewportSize({ width: 844, height: 390 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});

test('WebGL context loss really enters fallback and retry restores a canvas', async ({ page }) => {
  await page.goto('/?unit=F03-U02');
  await expect(page.getByRole('button', { name: 'Select F03-U02 in 3D' })).toBeVisible();
  const lost = await page.locator('canvas').evaluate((c) => {
    const gl = (c as HTMLCanvasElement).getContext('webgl2');
    const ext = gl?.getExtension('WEBGL_lose_context');
    if (!ext) return false;
    ext.loseContext();
    return true;
  });
  expect(lost).toBe(true);
  await expect(page.getByText('2D APARTMENT BROWSER', { exact: true })).toBeVisible();
  await expect(page.getByTestId('unit-card')).toContainText('F03-U02');
  await expect(page.getByText('The graphics connection was lost.', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: 'Retry 3D', exact: false }).click();
  await expect(page.locator('canvas')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Select F03-U02 in 3D' })).toBeVisible();
});
