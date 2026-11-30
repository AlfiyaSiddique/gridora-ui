import { expect, test } from '@playwright/test';

import type { Shuttle } from '../../src/api/types';
import { Api } from './support/api';
import { ROLES, storageStatePath } from './support/env';

const STATUS_LABEL: Record<Shuttle['status'], string> = {
  IDLE: 'Idle',
  BUSY: 'Busy',
  CHARGING: 'Charging',
  MAINTENANCE: 'Maintenance',
  OFFLINE: 'Offline',
};

for (const role of ROLES) {
  test.describe(`shuttle page as ${role}`, () => {
    test.use({ storageState: storageStatePath(role) });

    test(`${role} sees the stored shuttle identifier, status and battery`, async ({ page, request }) => {
      const shuttle: Shuttle = await (await Api.as(request, role).get('/api/shuttle/')).json();
      await page.goto('/shuttle');
      await expect(page.getByTestId('shuttle-identifier')).toHaveText(shuttle.identifier);
      await expect(page.getByTestId('shuttle-status')).toHaveText(STATUS_LABEL[shuttle.status]);
      await expect(page.getByTestId('shuttle-battery')).toHaveText(`${shuttle.battery_percent}%`);
    });
  });
}
