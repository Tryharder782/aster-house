import { test, expect } from '@playwright/test';

test('The Atelier opens on demand, connects the room views and returns to the selected apartment', async ({
  page,
}) => {
  test.setTimeout(65000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const scene = page.locator('canvas');
  const modules: string[] = [];
  page.on('request', (req) => {
    if (req.url().includes('/scene/atelier/')) modules.push(req.url());
  });
  await page.goto('/');
  await expect(button('Explore The Sky Terrace')).toBeVisible();
  await button('Select floor 4').click();
  await button('Select F04-U03 in 3D').click();
  await expect(page.getByTestId('unit-card')).toContainText('F04-U03');
  expect(modules).toHaveLength(0);
  await button('Explore interior').click();
  await expect(scene).toHaveAttribute('data-atelier', '0', { timeout: 20000 });
  await expect(page).toHaveURL(/unit=F04-U03&interior=1/);
  await expect(page.locator('.suite-loading')).toHaveCount(0);
  await expect(button('Living')).toBeInViewport();
  await button('Living').click();
  await expect(scene).toHaveAttribute('data-atelier', '1');
  await expect(page.locator('.suite-loading')).toHaveCount(0);
  await button('View golden').click();
  await expect(button('View golden')).toHaveAttribute('aria-pressed', 'true');
  const first = await scene.screenshot();
  await page.keyboard.down('w');
  await page.waitForTimeout(460);
  await page.keyboard.up('w');
  expect(first.equals(await scene.screenshot())).toBe(false);
  await button('Enter fullscreen').click();
  for (const [i, label] of ['Kitchen', 'Bedroom', 'Bath', 'Window'].entries()) {
    await button(label).click();
    await expect(scene).toHaveAttribute('data-atelier', String(i + 2));
  }
  await button('Exit fullscreen').click();
  await button('View evening').click();
  await button('Overview').click();
  await expect(scene).toHaveAttribute('data-atelier', '0');
  await button('Exit interior').click();
  await expect(button('Select F04-U03 in 3D')).toBeVisible();
  await expect(page).not.toHaveURL(/interior/);
  await page.goBack();
  await expect(button('Living')).toBeVisible();
  await page.goForward();
  await expect(button('Explore interior')).toBeVisible();
  await button('Select F04-U01 in 3D').click();
  await expect(page.getByTestId('unit-card')).toContainText('F04-U01');
  await expect(button('Explore interior')).toHaveCount(0);
  expect(errors).toEqual([]);
});
test('Atelier links, touch walking, filtering and a 2D plan at phone width', async ({
  browser,
  baseURL,
}) => {
  test.setTimeout(45000);
  const context = await browser.newContext({
    baseURL,
    viewport: { width: 360, height: 800 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
  });
  const page = await context.newPage();
  const btn = (name: string) => page.getByRole('button', { name, exact: true });
  await page.goto('/?unit=F03-U02&interior=1');
  await expect(page.locator('canvas')).toHaveAttribute('data-atelier', '0', { timeout: 16000 });
  await btn('Bedroom').tap();
  await expect(page.locator('canvas')).toHaveAttribute('data-atelier', '3');
  await btn('Turn right').tap();
  await btn('Move forward').tap();
  await btn('Window').tap();
  await btn('View evening').tap();
  await expect(btn('Window')).toHaveAttribute('aria-pressed', 'true');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  await page.getByText('Refine your search').click();
  await page.getByLabel('Bedrooms', { exact: true }).selectOption('3');
  await expect(btn('Exit interior')).toHaveCount(0);
  await expect(page).not.toHaveURL(/interior|unit=/);
  await page.goto('/?unit=F04-U03&interior=1&view=2d');
  await expect(page.getByRole('img', { name: /F04-U03 schematic/ })).toBeVisible();
  await expect(page.locator('canvas')).toHaveCount(0);
  await context.close();
});
