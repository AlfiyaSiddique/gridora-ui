import { expect, test } from '@playwright/test';

import { storageStatePath } from './support/env';

test.describe('public home page', () => {
  test('introduces the product and leads visitors to sign in (no public sign-up)', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('always in sync');
    await expect(page.getByText('there is no public sign-up')).toBeVisible();
    await expect(page.getByRole('link', { name: /sign up|register|create account/i })).toHaveCount(0);

    // In-page navigation reaches the sections.
    await page.getByRole('navigation', { name: 'Page sections' }).getByRole('link', { name: 'How it works' }).click();
    await expect(page.getByRole('heading', { name: 'From transfer point to storage and back' })).toBeInViewport();

    await page.getByRole('main').getByRole('link', { name: 'Sign in' }).first().click();
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
    await page.getByRole('link', { name: 'Back to home' }).click();
    await expect(page).toHaveURL(/\/$/);
  });

  test.describe('when already signed in', () => {
    test.use({ storageState: storageStatePath('technician') });

    test('offers a shortcut back into the app', async ({ page }) => {
      await page.goto('/');
      await page.getByRole('banner').getByRole('link', { name: 'Open floor map' }).click();
      await expect(page).toHaveURL(/\/floor$/);
      await expect(page.getByTestId('cell-A1')).toBeVisible();
    });
  });
});
