import { test, expect } from '@playwright/test';
test('optimized models render in a close review with both tree LODs', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.goto('/artifacts/model-review.html');
  await expect(page.locator('body')).toHaveAttribute('data-ready', 'true');
  expect(
    Number(await page.locator('body').getAttribute('data-max-texture-size')),
  ).toBeLessThanOrEqual(384);
  const standard = await page
    .locator('canvas')
    .screenshot({ path: 'artifacts/screenshots/models-standard-detail.png' });
  await page.getByRole('button', { name: 'Show Light tree', exact: true }).click();
  const light = await page
    .locator('canvas')
    .screenshot({ path: 'artifacts/screenshots/models-light-detail.png' });
  expect(standard.equals(light)).toBe(false);
  expect(errors).toEqual([]);
});
