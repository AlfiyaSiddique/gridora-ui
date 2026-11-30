import { expect, test } from '@playwright/test';

import type { Dashboard } from '../../src/api/types';
import { Api } from './support/api';
import { storageStatePath } from './support/env';

test.use({ storageState: storageStatePath('auditor') });

test.describe('audit dashboard', () => {
  test('current counts match the live floor and history covers seven days', async ({ page, request }) => {
    const api = Api.as(request, 'auditor');
    const { summary } = await api.warehouse();
    const dashboard: Dashboard = await (await api.get('/api/dashboard/')).json();
    const today = dashboard.history.at(-1)!;

    await page.goto('/dashboard');
    await expect(page.getByTestId('stat-occupied')).toHaveText(String(summary.occupied));
    await expect(page.getByTestId('stat-free')).toHaveText(String(summary.free));
    expect(summary.occupied + summary.free).toBe(24);

    // Seven consecutive days, ending with today's live value.
    expect(dashboard.history).toHaveLength(7);
    expect(today.is_today).toBe(true);
    expect(today.occupied).toBe(summary.occupied);
    const historyTable = page.getByTestId('history-table');
    await expect(historyTable.locator('thead th')).toHaveCount(8);
    await expect(historyTable.locator('thead th').last()).toHaveText('Today');
    await expect(page.getByTestId(`history-occupied-${today.date}`)).toHaveText(String(summary.occupied));
    for (const day of dashboard.history) {
      await expect(page.getByTestId(`history-free-${day.date}`)).toHaveText(String(24 - day.occupied));
    }
    await expect(page.getByTestId('history-definition')).toContainText('end of that day');

    await expect(page.getByTestId('inventory-table').locator('tbody tr')).toHaveCount(summary.occupied);
  });

  test('a new load shows up in today’s history and the movement ledger', async ({ page, request }) => {
    const technician = Api.as(request, 'technician');
    const before = (await technician.warehouse()).summary.occupied;
    const [target] = await technician.freeLocations();
    const pallet = await technician.load(target);

    try {
      await page.goto('/dashboard');
      const today = (await (await Api.as(request, 'auditor').get('/api/dashboard/')).json()).history.at(-1).date;
      await expect(page.getByTestId(`history-occupied-${today}`)).toHaveText(String(before + 1));
      const latest = page.getByTestId('activity-feed').locator('.mantine-Timeline-item').first();
      await expect(latest).toContainText(`${pallet.pallet_number} loaded into ${target}`);
      await expect(latest).toContainText(pallet.loaded_by);
    } finally {
      await technician.unloadQuietly(pallet.id);
    }
  });
});
