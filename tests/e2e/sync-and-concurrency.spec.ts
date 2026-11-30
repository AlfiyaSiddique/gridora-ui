import { expect, test } from '@playwright/test';

import { Api, uniquePallet } from './support/api';
import { storageStatePath } from './support/env';
import { cell, expectCellState, fillLoadForm } from './support/ui';

const FIVE_SECONDS = 5_000;

test('changes made in another session appear within five seconds', async ({ browser, request }) => {
  const api = Api.as(request, 'technician');
  const [target] = await api.freeLocations();
  const technician = await browser.newContext({ storageState: storageStatePath('technician') });
  const auditor = await browser.newContext({ storageState: storageStatePath('auditor') });
  let palletId: number | undefined;

  try {
    const techPage = await technician.newPage();
    const auditPage = await auditor.newPage();
    await auditPage.goto('/floor');
    await expectCellState(auditPage, target, 'free');

    // Technician loads through the UI in their own session...
    await techPage.goto('/floor');
    await cell(techPage, target).click();
    await techPage.getByRole('button', { name: 'Load a pallet here' }).click();
    const pallet = uniquePallet();
    const dialog = await fillLoadForm(techPage, pallet);
    await dialog.getByRole('button', { name: 'Load pallet' }).click();
    await expect(techPage.getByText('Pallet stored')).toBeVisible();
    palletId = (await api.location(target)).pallet?.id;

    // ...and the auditor's open page shows it without a reload.
    await expectCellState(auditPage, target, 'occupied', FIVE_SECONDS);
    await expect(cell(auditPage, target)).toContainText(pallet.pallet_number);

    // The reverse direction: an unload elsewhere frees the cell on screen.
    await api.unloadQuietly(palletId);
    await expectCellState(auditPage, target, 'free', FIVE_SECONDS);
  } finally {
    await api.unloadQuietly(palletId);
    await technician.close();
    await auditor.close();
  }
});

test.describe('conflicting operations', () => {
  test.use({ storageState: storageStatePath('technician') });

  test('a stale unload is rejected instead of affecting another pallet', async ({ page, request }) => {
    const technicianApi = Api.as(request, 'technician');
    const adminApi = Api.as(request, 'admin');
    const [target] = await technicianApi.freeLocations();
    const pallet = await technicianApi.load(target);

    await page.goto('/floor');
    await cell(page, target).click();
    await page.getByRole('button', { name: 'Unload to A1' }).click();
    const dialog = page.getByRole('dialog', { name: 'Unload pallet' });
    await expect(dialog).toBeVisible();

    // Another user unloads the same pallet while this dialog is open.
    expect((await adminApi.post(`/api/pallets/${pallet.id}/unload/`)).status()).toBe(200);
    await dialog.getByRole('button', { name: 'Unload to A1' }).click();

    await expect(page.getByText('Unload failed')).toBeVisible();
    await expect(page.getByText(`Pallet ${pallet.pallet_number} was already unloaded from ${target}`)).toBeVisible();
    await expectCellState(page, target, 'free');
  });

  test('loading into a location that was just filled is rejected', async ({ page, request }) => {
    const api = Api.as(request, 'technician');
    const [target] = await api.freeLocations();
    let winner: number | undefined;

    try {
      await page.goto('/floor');
      await cell(page, target).click();
      await page.getByRole('button', { name: 'Load a pallet here' }).click();
      const dialog = await fillLoadForm(page, uniquePallet());

      // Someone else fills the destination before this user submits.
      winner = (await api.load(target)).id;
      await dialog.getByRole('button', { name: 'Load pallet' }).click();

      await expect(dialog.getByTestId('load-error')).toContainText(`${target} is already occupied`);
      expect((await api.location(target)).pallet?.id).toBe(winner);
    } finally {
      await api.unloadQuietly(winner);
    }
  });
});
