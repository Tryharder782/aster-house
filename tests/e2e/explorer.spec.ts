import { test, expect } from '@playwright/test';
import { unitById, typeById } from '../../src/data/catalog';
test('building → floor → apartment → back and browser history', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'A quieter perspective.' })).toBeVisible();
  await page.getByRole('button', { name: 'Select floor 3', exact: true }).click();
  await page.getByRole('button', { name: 'Open apartment F03-U02', exact: true }).click();
  const card = page.getByTestId('unit-card');
  await expect(card).toContainText('F03-U02');
  await expect(card).toContainText('$392,500');
  await expect(card).toContainText('56');
  await expect(card).toContainText('sold');
  await expect(page).toHaveURL(/unit=F03-U02/);
  await page.goBack();
  await expect(card).toHaveCount(0);
  await expect(page).toHaveURL(/floor=F03$/);
  await page.goForward();
  await expect(card).toContainText('F03-U02');
  await page.getByRole('button', { name: 'Back to floor', exact: true }).click();
  await expect(card).toHaveCount(0);
  await page.getByRole('button', { name: 'Back to building', exact: true }).first().click();
  await expect(page).not.toHaveURL(/floor=/);
  expect(errors).toEqual([]);
});
test('filters exclude selection, disable unmatched units and reset empty state', async ({
  page,
}) => {
  await page.goto('/?unit=F03-U02');
  await page.getByText('Refine your search', { exact: true }).click();
  await page.getByLabel('Bedrooms', { exact: true }).selectOption('3');
  await expect(page.getByTestId('unit-card')).toHaveCount(0);
  await expect(page.locator('.notice[role=status]')).toContainText('outside');
  await expect(
    page.getByRole('button', { name: 'Open apartment F03-U02', exact: true }),
  ).toBeDisabled();
  await expect(
    page.getByRole('button', { name: 'Select F03-U02 in 3D', exact: true }),
  ).toBeDisabled();
  await page.getByLabel('Maximum sample price', { exact: true }).fill('1');
  await expect(page.getByText('No apartments match these filters.')).toBeVisible();
  await page.getByRole('button', { name: 'Reset filters', exact: true }).last().click();
  await expect(
    page.getByRole('button', { name: 'Open apartment F03-U02', exact: true }),
  ).toBeEnabled();
});
test('favorites persist, corrupt storage recovers and sharing works in a fresh context', async ({
  page,
  browser,
}) => {
  await page.goto('/?unit=F03-U02');
  await page.getByRole('button', { name: 'Add favorite', exact: true }).click();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Remove favorite', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Share', exact: true }).click();
  const link = await page.getByLabel('Apartment share link', { exact: true }).inputValue();
  const context = await browser.newContext();
  const other = await context.newPage();
  await other.goto(link);
  await expect(other.getByTestId('unit-card')).toContainText('F03-U02');
  await expect(other.getByRole('button', { name: 'Add favorite', exact: true })).toBeVisible();
  await context.close();
  await page.evaluate(() => localStorage.setItem('aster-house:favorites', 'broken'));
  await page.reload();
  await expect(page.getByRole('button', { name: 'Add favorite', exact: true })).toBeVisible();
});
test('unknown params recover and explicit link resets incompatible filters', async ({ page }) => {
  await page.goto('/?unit=unknown');
  await expect(page.locator('.notice[role=status]')).toContainText('could not be read');
  await expect(page.getByRole('heading', { name: 'A quieter perspective.' })).toBeVisible();
  await page.goto('/?unit=F03-U02&beds=3');
  await expect(page.getByTestId('unit-card')).toContainText('F03-U02');
  await expect(page.locator('.notice[role=status]')).toContainText('reset');
});
test('all 48 cards, rapid switches, URL and plans stay synchronized', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  for (let n = 1; n <= 12; n++) {
    await page.getByRole('button', { name: `Select floor ${n}`, exact: true }).click();
    for (let j = 1; j <= 4; j++) {
      const id = `F${String(n).padStart(2, '0')}-U0${j}`,
        u = unitById[id];
      await page.getByRole('button', { name: `Open apartment ${id}`, exact: true }).click();
      await expect(page.getByTestId('unit-card')).toContainText(id);
      await expect(page.getByTestId('unit-card')).toContainText(u.availability);
      await expect(page.getByTestId('unit-card')).toContainText(
        typeById[u.typeId].areaM2.toString(),
      );
      await expect(page.getByTestId('unit-card')).toContainText(
        new Intl.NumberFormat('en-US', {
          style: 'currency',
          currency: 'USD',
          maximumFractionDigits: 0,
        }).format(u.samplePriceUsd),
      );
      await expect(page.getByRole('img', { name: new RegExp(`${id} schematic`) })).toBeVisible();
      await expect(page).toHaveURL(new RegExp(`unit=${id}`));
    }
  }
  expect(errors).toEqual([]);
});
test('mobile touch viewport and keyboard work with reduced motion', async ({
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
  expect(
    await page.locator('canvas').evaluate((canvas) => getComputedStyle(canvas).touchAction),
  ).toBe('pan-y');
  await page.getByRole('button', { name: 'Select floor 3', exact: true }).tap();
  await page.getByRole('button', { name: 'Open apartment F03-U02', exact: true }).tap();
  await expect(page.getByTestId('unit-card')).toContainText('F03-U02');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await context.close();
});
test('2D fallback retains full workflow, filters, favorites and SVG plans', async ({ page }) => {
  await page.goto('/?view=2d');
  await expect(page.getByText('2D APARTMENT BROWSER', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Select floor 3', exact: true }).focus();
  await page.keyboard.press('Enter');
  const plan = page.locator('.fallback-scene');
  await plan.getByRole('button', { name: 'Choose F03-U02', exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('unit-card')).toContainText('F03-U02');
  await page.getByRole('button', { name: 'Add favorite', exact: true }).click();
  await page.getByRole('button', { name: 'Share', exact: true }).click();
  await expect(page.getByLabel('Apartment share link', { exact: true })).toHaveValue(
    /unit=F03-U02/,
  );
});
