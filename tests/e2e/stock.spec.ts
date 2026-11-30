import { expect, test } from '@playwright/test';

import { Api, uniquePallet } from './support/api';
import { storageStatePath } from './support/env';
import { cell, expectCellState, fillLoadForm } from './support/ui';

test.use({ storageState: storageStatePath('technician') });

test.describe('stock operations (technician)', () => {
  test('loads a pallet into a chosen free location and persists it', async ({ page, request }) => {
    const api = Api.as(request, 'technician');
    const [target] = await api.freeLocations();
    const pallet = uniquePallet();
    let palletId: number | undefined;

    try {
      await page.goto('/floor');
      await expectCellState(page, target, 'free');
      await cell(page, target).click();
      await page.getByRole('button', { name: 'Load a pallet here' }).click();

      const dialog = await fillLoadForm(page, pallet);
      await expect(dialog.getByLabel('Destination')).toHaveValue(new RegExp(`^${target}`));
      await dialog.getByRole('button', { name: 'Load pallet' }).click();

      await expect(page.getByText('Pallet stored')).toBeVisible();
      await expect(dialog).toBeHidden();
      await expectCellState(page, target, 'occupied');
      await expect(cell(page, target)).toContainText(pallet.pallet_number);
      await expect(page.getByTestId('detail-pallet-number')).toHaveText(pallet.pallet_number);

      // Persisted on the server, not just in browser state.
      const stored = (await api.location(target)).pallet;
      expect(stored).toMatchObject({ ...pallet, location: target, loaded_by: expect.any(String) });
      palletId = stored!.id;
      await page.reload();
      await expectCellState(page, target, 'occupied');
    } finally {
      await api.unloadQuietly(palletId);
    }
  });

  test('unloads a pallet after confirmation and frees its location', async ({ page, request }) => {
    const api = Api.as(request, 'technician');
    const [target] = await api.freeLocations();
    const pallet = await api.load(target);

    await page.goto('/floor');
    await cell(page, target).click();
    await page.getByRole('button', { name: 'Unload to A1' }).click();
    const dialog = page.getByRole('dialog', { name: 'Unload pallet' });
    await expect(dialog).toContainText(pallet.pallet_number);
    await dialog.getByRole('button', { name: 'Unload to A1' }).click();

    await expect(page.getByText('Pallet unloaded')).toBeVisible();
    await expectCellState(page, target, 'free');
    const record = await (await api.get(`/api/pallets/${pallet.id}/`)).json();
    expect(record.unloaded_at).not.toBeNull();
    expect(record.unloaded_by).toBeTruthy();
  });

  test('blocks invalid input in the dialog and shows server conflicts', async ({ page, request }) => {
    const api = Api.as(request, 'technician');
    const [occupiedBy, destination] = await api.freeLocations(2);
    const existing = await api.load(occupiedBy);

    try {
      await page.goto('/floor');
      await page.getByRole('button', { name: 'Load pallet' }).click();
      const dialog = page.getByRole('dialog', { name: 'Load pallet' });

      // Client-side validation: nothing is sent for an invalid form.
      await dialog.getByLabel('Quantity').fill('0');
      await dialog.getByRole('button', { name: 'Load pallet' }).click();
      await expect(dialog.getByText('Use 3–20 letters, digits or hyphens, e.g. PLT-1042')).toBeVisible();
      await expect(dialog.getByText('Enter a whole number from 1 to 100,000')).toBeVisible();

      // Server-side rule: a pallet number already in stock is rejected with a 409.
      await fillLoadForm(page, { ...uniquePallet(), pallet_number: existing.pallet_number });
      await dialog.getByLabel('Destination').click();
      await page.getByRole('option', { name: new RegExp(`^${destination}`) }).click();
      await dialog.getByRole('button', { name: 'Load pallet' }).click();

      await expect(dialog.getByTestId('load-error')).toContainText(`already in stock at ${occupiedBy}`);
      await expect(dialog).toBeVisible();
      expect((await api.location(destination)).pallet).toBeNull();
    } finally {
      await api.unloadQuietly(existing.id);
    }
  });
});
