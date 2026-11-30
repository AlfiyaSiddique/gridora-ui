import { expect, test } from '@playwright/test';

import { Api, strongPassword, uniqueName } from './support/api';
import { storageStatePath } from './support/env';
import { signIn } from './support/ui';

test.use({ storageState: storageStatePath('admin') });

test.describe('user administration (admin)', () => {
  test('admin creates a technician who can sign in, then changes their role', async ({ page, browser }) => {
    test.slow(); // signs in a second user in a fresh browser context
    const username = uniqueName('e2e_tech');
    const password = strongPassword();

    await page.goto('/users');
    await page.getByRole('button', { name: 'Add user' }).click();
    const dialog = page.getByRole('dialog', { name: 'Add user' });
    await dialog.getByLabel('Username').fill(username);
    await dialog.getByLabel(/^Password/).fill(password);
    await dialog.getByLabel('Confirm password').fill(password);
    await dialog.getByRole('button', { name: 'Create user' }).click();
    await expect(page.getByText(`${username} can now sign in.`)).toBeVisible();
    const row = page.getByTestId(`user-row-${username}`);
    await expect(row.getByLabel(`Role for ${username}`)).toHaveValue('Technician');

    const userContext = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    try {
      const userPage = await userContext.newPage();
      await signIn(userPage, username, password);
      await expect(userPage.getByRole('button', { name: 'Load pallet' })).toBeVisible();

      // Promote to auditor: the open session loses stock actions and gains the dashboard.
      await row.getByLabel(`Role for ${username}`).click();
      await page.getByRole('option', { name: 'Auditor' }).click();
      await expect(page.getByText(`${username} is now auditor.`)).toBeVisible();
      await userPage.reload();
      await expect(userPage.getByRole('link', { name: 'Audit dashboard' })).toBeVisible();
      await expect(userPage.getByRole('button', { name: 'Load pallet' })).toHaveCount(0);
    } finally {
      await userContext.close();
    }
  });

  test('password reset and access removal end existing sessions', async ({ page, browser, request }) => {
    test.slow(); // three sign-ins in a second browser context
    const oldPassword = strongPassword();
    const newPassword = strongPassword();
    const user = await Api.as(request, 'admin').createUser('TECHNICIAN', oldPassword);
    const userContext = await browser.newContext({ storageState: { cookies: [], origins: [] } });

    try {
      const userPage = await userContext.newPage();
      await signIn(userPage, user.username, oldPassword);
      await expect(userPage.getByTestId('current-user')).toHaveText(user.username);

      await page.goto('/users');
      const row = page.getByTestId(`user-row-${user.username}`);
      await row.getByRole('button', { name: `Actions for ${user.username}` }).click();
      await page.getByRole('menuitem', { name: 'Reset password' }).click();
      const dialog = page.getByRole('dialog', { name: `Reset password · ${user.username}` });
      await dialog.getByLabel(/^New password/).fill(newPassword);
      await dialog.getByLabel('Confirm new password').fill(newPassword);
      await dialog.getByRole('button', { name: 'Set password' }).click();
      await expect(page.getByText('Password reset')).toBeVisible();

      // The open session is revoked: the next poll returns 401 and the UI signs out.
      await expect(userPage).toHaveURL(/\/login$/);
      await expect(userPage.getByText('Your session has ended. Please sign in again.')).toBeVisible();
      await signIn(userPage, user.username, oldPassword);
      await expect(userPage.getByTestId('login-error')).toBeVisible();
      await signIn(userPage, user.username, newPassword);
      await expect(userPage.getByTestId('current-user')).toHaveText(user.username);

      // Remove access: session ends again and the account can no longer sign in.
      await row.getByRole('button', { name: `Actions for ${user.username}` }).click();
      await page.getByRole('menuitem', { name: 'Remove access' }).click();
      await page.getByRole('button', { name: 'Remove access' }).click();
      await expect(row.getByTestId('user-access')).toHaveText('Access removed');
      await expect(userPage).toHaveURL(/\/login$/);
      await signIn(userPage, user.username, newPassword);
      await expect(userPage.getByTestId('login-error')).toHaveText('Invalid username or password.');
    } finally {
      await userContext.close();
    }
  });

  test('administrator accounts are locked from in-app changes', async ({ page }) => {
    await page.goto('/users');
    const adminRow = page.locator('[data-testid^="user-row-"]').filter({ has: page.getByLabel('Managed by setup') }).first();
    await expect(adminRow).toBeVisible();
    await expect(adminRow.getByRole('button', { name: /^Actions for/ })).toHaveCount(0);
  });
});
