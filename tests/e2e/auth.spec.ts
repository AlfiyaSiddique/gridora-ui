import { expect, test } from '@playwright/test';

import { Api, strongPassword } from './support/api';
import { credentials, storageStatePath } from './support/env';
import { signIn } from './support/ui';

test.describe('authentication', () => {
  test('rejects a wrong password without signing in', async ({ page }) => {
    const { username } = credentials('auditor');
    await signIn(page, username, 'definitely-not-the-password');

    await expect(page.getByTestId('login-error')).toHaveText('Invalid username or password.');
    await expect(page).toHaveURL(/\/login$/);
    expect(await page.evaluate(() => localStorage.getItem('gridora.token'))).toBeNull();
  });

  test('sends signed-out visitors to the login page', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
  });

  test('sign out revokes the session token on the server', async ({ page, request }) => {
    // A throwaway user: signing out a shared demo account would revoke the
    // token other tests reuse (one token per user).
    const password = strongPassword();
    const user = await Api.as(request, 'admin').createUser('AUDITOR', password);

    await signIn(page, user.username, password);
    await expect(page.getByTestId('current-user')).toHaveText(user.username);
    const token = await page.evaluate(() => localStorage.getItem('gridora.token'));

    await page.getByRole('button', { name: 'Sign out' }).click();
    await expect(page).toHaveURL(/\/login$/);
    expect(await page.evaluate(() => localStorage.getItem('gridora.token'))).toBeNull();
    const reuse = await new Api(request, token).get('/api/auth/me/');
    expect(reuse.status()).toBe(401);
  });
});

test.describe('role-based navigation', () => {
  const expectations = {
    admin: { nav: ['Floor map', 'Audit dashboard', 'Shuttle', 'Users'], hidden: [], canLoad: true },
    auditor: { nav: ['Floor map', 'Audit dashboard', 'Shuttle'], hidden: ['Users'], canLoad: false },
    technician: { nav: ['Floor map', 'Shuttle'], hidden: ['Audit dashboard', 'Users'], canLoad: true },
  } as const;

  for (const [role, expected] of Object.entries(expectations)) {
    test.describe(role, () => {
      test.use({ storageState: storageStatePath(role as keyof typeof expectations) });

      test(`${role} sees only permitted areas and actions`, async ({ page }) => {
        await page.goto('/floor');
        const nav = page.getByRole('navigation', { name: 'Main navigation' });
        for (const label of expected.nav) await expect(nav.getByRole('link', { name: label })).toBeVisible();
        for (const label of expected.hidden) await expect(nav.getByRole('link', { name: label })).toHaveCount(0);
        await expect(page.getByRole('button', { name: 'Load pallet' })).toHaveCount(expected.canLoad ? 1 : 0);
      });
    });
  }
});
