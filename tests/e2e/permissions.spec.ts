import { expect, test } from '@playwright/test';

import { Api, uniquePallet } from './support/api';
import { storageStatePath } from './support/env';
import { cell } from './support/ui';

test.describe('auditor (read-only)', () => {
  test.use({ storageState: storageStatePath('auditor') });

  test('can inspect pallets but has no stock actions', async ({ page, request }) => {
    const occupied = await Api.as(request, 'auditor').occupiedLocation();
    await page.goto('/floor');
    await cell(page, occupied.code).click();

    await expect(page.getByTestId('detail-pallet-number')).toHaveText(occupied.pallet!.pallet_number);
    await expect(page.getByRole('button', { name: 'Unload to A1' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Load pallet' })).toHaveCount(0);
  });

  test('is shown an access message for user administration', async ({ page }) => {
    await page.goto('/users');
    await expect(page.getByRole('heading', { name: 'You don’t have access to this page' })).toBeVisible();
  });
});

test.describe('technician', () => {
  test.use({ storageState: storageStatePath('technician') });

  test('cannot open the audit dashboard', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page.getByRole('heading', { name: 'You don’t have access to this page' })).toBeVisible();
  });
});

test('the API enforces roles even when the UI is bypassed', async ({ request }) => {
  const auditor = Api.as(request, 'auditor');
  const technician = Api.as(request, 'technician');
  const anonymous = new Api(request, null);
  const [free] = await auditor.freeLocations();
  const occupied = await auditor.occupiedLocation();

  const load = await auditor.post('/api/pallets/', { ...uniquePallet(), location: free });
  expect(load.status()).toBe(403);
  expect((await load.json()).detail).toContain('Only technicians and administrators');
  expect((await auditor.post(`/api/pallets/${occupied.pallet!.id}/unload/`)).status()).toBe(403);
  expect((await technician.get('/api/dashboard/')).status()).toBe(403);
  expect((await technician.get('/api/users/')).status()).toBe(403);
  expect((await auditor.post('/api/users/', { username: 'x', role: 'AUDITOR', password: 'x' })).status()).toBe(403);
  expect((await anonymous.get('/api/warehouse/')).status()).toBe(401);

  // Nothing changed as a result of the rejected calls.
  expect((await auditor.location(free)).pallet).toBeNull();
  expect((await auditor.location(occupied.code)).pallet?.id).toBe(occupied.pallet!.id);
});
