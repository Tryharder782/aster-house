import { test, expect } from '@playwright/test';

test('unavailable WebGL, storage and clipboard keep the apartment workflow usable', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      type: string,
      ...args: unknown[]
    ) {
      if (type === 'webgl2' || type === 'webgl') return null;
      return original.apply(this, [type, ...args] as Parameters<typeof original>);
    } as typeof original;
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new Error('Storage blocked');
      },
    });
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });
  });
  await page.goto('/?unit=F03-U02');
  await expect(page.getByText('2D APARTMENT BROWSER', { exact: true })).toBeVisible();
  await expect(page.getByTestId('unit-card')).toContainText('F03-U02');
  await page.getByRole('button', { name: 'Add favorite', exact: true }).click();
  await expect(page.locator('.notice')).toContainText('Browser storage is unavailable');
  await page.getByRole('button', { name: 'Share', exact: true }).click();
  await expect(page.getByLabel('Apartment share link', { exact: true })).toHaveValue(
    /unit=F03-U02/,
  );
  await expect(page.locator('.notice')).toContainText('Copy the apartment link');
});

test('amenities reveal corresponding scene hotspots and back restores the unit panel', async ({
  page,
}) => {
  await page.goto('/?unit=F03-U02');
  await page.getByRole('button', { name: 'Amenities', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Explore The Sky Terrace' })).toBeVisible();
  // Select the podium from its DOM alternative before clicking its now-framed 3D hotspot.
  // The roof view correctly hides markers that project outside the canvas.
  await page
    .locator('.amenity-card')
    .getByRole('button', { name: /The Movement Studio/ })
    .click();
  await expect(
    page.getByRole('button', { name: 'Explore The Movement Studio', exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Explore The Movement Studio', exact: true }).click();
  await expect(
    page.getByText('A light-filled studio overlooking the garden.', { exact: false }),
  ).toBeVisible();
  await page.goBack();
  await expect(page.getByTestId('unit-card')).toContainText('F03-U02');
});

test('actual tower raycasting selects a floor and 3D markers select its apartment', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Explore The Sky Terrace' })).toBeVisible();
  await page.getByRole('button', { name: 'View building', exact: true }).click();
  const box = (await page.locator('canvas').boundingBox())!;
  let found = false;
  for (let i = 20; i < 95; i++) {
    const x = box.x + box.width * 0.61,
      y = box.y + (box.height * i) / 100;
    await page.mouse.move(x, y);
    // Air above the tower has no tooltip; inspect without waiting for a nonexistent element.
    await page.waitForTimeout(20);
    const tooltip = await page
      .locator('.floor-tooltip')
      .evaluateAll((nodes) => nodes[0]?.textContent ?? null);
    if (tooltip === 'Floor 3') {
      await page.mouse.click(x, y);
      found = true;
      break;
    }
  }
  expect(found).toBe(true);
  await expect(page).toHaveURL(/floor=F03/);
  const marker = page.getByRole('button', { name: 'Select F03-U02 in 3D', exact: true });
  await expect(marker).toBeVisible();
  const markerBox = (await marker.boundingBox())!;
  // Click the visible footprint below the marker, exercising the unit mesh raycaster.
  await page.mouse.click(markerBox.x + markerBox.width / 2, markerBox.y + markerBox.height + 10);
  await expect(page.getByTestId('unit-card')).toContainText('F03-U02');
  await page.getByRole('button', { name: 'Select F03-U03 in 3D', exact: true }).click();
  await expect(page.getByTestId('unit-card')).toContainText('F03-U03');
});

test('keyboard-only DOM selection works alongside the 3D scene', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Explore The Sky Terrace' })).toBeVisible();
  const tabTo = async (label: string) => {
    for (let i = 0; i < 70; i++) {
      await page.keyboard.press('Tab');
      if (
        await page.evaluate(
          (text) => document.activeElement?.getAttribute('aria-label') === text,
          label,
        )
      )
        return;
    }
    throw new Error(`Could not reach ${label} with Tab`);
  };
  await tabTo('Select floor 3');
  await page.keyboard.press('Enter');
  await tabTo('Open apartment F03-U02');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('unit-card')).toContainText('F03-U02');
  await tabTo('Back to floor');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('unit-card')).toHaveCount(0);
});
