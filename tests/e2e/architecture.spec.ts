import { test, expect } from '@playwright/test';
test('architectural views expose garden, entrance and roof with working selection', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text());
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(
    page.getByRole('button', { name: 'Explore The Sky Terrace', exact: true }),
  ).toBeVisible();
  await expect(page.locator('canvas')).toHaveAttribute('data-reflection', 'courtyard');
  for (const name of ['garden', 'entry'] as const) {
    const button = page.getByRole('button', { name: `View ${name}`, exact: true });
    await button.click();
    await expect(button).toHaveAttribute('aria-pressed', 'true');
    await page.screenshot({ path: `artifacts/screenshots/${name}-desktop.png`, fullPage: true });
    const style = await page.addStyleTag({
      content:
        '.scene-marker-anchor,.scene-heading,.breadcrumbs,.floor-selector,.scene-toolbar,.scene-footer,.skip-intro,.scene-views{visibility:hidden!important}',
    });
    await page.locator('canvas').screenshot({
      path: `artifacts/screenshots/amenity-${name === 'entry' ? 'fitness' : 'courtyard'}.png`,
    });
    if (name === 'entry') {
      const canvas = page.locator('canvas');
      const bounds = (await canvas.boundingBox())!;
      const x = bounds.x + bounds.width * 0.62;
      const y = bounds.y + bounds.height * 0.59;
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x - bounds.height * 0.24, y, { steps: 20 });
      await page.mouse.up();
      // Allow the damped orbit to settle on the parking-side podium seam.
      await page.waitForTimeout(600);
      await canvas.screenshot({ path: 'artifacts/screenshots/podium-parking-side.png' });
    }
    await style.evaluate((s) => s.parentNode?.removeChild(s));
  }
  await page.getByRole('button', { name: 'Amenities', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'Explore The Sky Terrace', exact: true }),
  ).toBeVisible();
  const style = await page.addStyleTag({
    content:
      '.scene-marker-anchor,.scene-heading,.breadcrumbs,.floor-selector,.scene-toolbar,.scene-footer,.skip-intro,.scene-views{visibility:hidden!important}',
  });
  await page.locator('canvas').screenshot({ path: 'artifacts/screenshots/amenity-terrace.png' });
  await style.evaluate((s) => s.parentNode?.removeChild(s));
  await page.getByRole('button', { name: 'Select floor 3', exact: true }).click();
  await page.getByRole('button', { name: 'Open apartment F03-U02', exact: true }).click();
  await expect(page.getByTestId('unit-card')).toContainText('F03-U02');
  expect(errors).toEqual([]);
});
