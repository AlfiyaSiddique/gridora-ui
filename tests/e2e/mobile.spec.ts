import { expect, test } from '@playwright/test';

import { Api } from './support/api';
import { storageStatePath } from './support/env';
import { cell } from './support/ui';

// Runs in the "mobile-chromium" project (Pixel 7 viewport and touch).
test.use({ storageState: storageStatePath('technician') });

test('the floor map works on a phone-sized screen', async ({ page, request }) => {
  const occupied = await Api.as(request, 'technician').occupiedLocation();
  await page.goto('/floor');

  // Whole floor visible, no sideways scrolling.
  await expect(page.locator('[data-testid^="cell-"]')).toHaveCount(25);
  for (const code of ['A1', 'E1', 'A5', 'E5']) await expect(cell(page, code)).toBeInViewport({ ratio: 0.9 });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);

  // Navigation collapses behind the burger menu.
  const nav = page.getByRole('navigation', { name: 'Main navigation' });
  await expect(nav.getByRole('link', { name: 'Shuttle' })).not.toBeInViewport();
  await page.getByRole('button', { name: 'Toggle navigation' }).click();
  await nav.getByRole('link', { name: 'Shuttle' }).click();
  await expect(page).toHaveURL(/\/shuttle$/);
  await page.goto('/floor');

  // Selecting an occupied cell opens a bottom sheet with its pallet.
  await cell(page, occupied.code).tap();
  const sheet = page.getByRole('dialog', { name: 'Location details' });
  await expect(sheet).toBeVisible();
  await expect(sheet.getByTestId('detail-pallet-number')).toHaveText(occupied.pallet!.pallet_number);
  await expect(sheet.getByRole('button', { name: 'Unload to A1' })).toBeVisible();
});
