import { expect, test as setup } from '@playwright/test';

import { credentials, ROLES, storageStatePath } from './support/env';
import { signIn } from './support/ui';

const ROLE_LABEL = { admin: 'Admin', auditor: 'Auditor', technician: 'Technician' };

// Each demo role signs in once through the real UI; later tests reuse the
// saved browser storage (which holds the API token).
for (const role of ROLES) {
  setup(`sign in as ${role}`, async ({ page }) => {
    const { username, password } = credentials(role);
    await signIn(page, username, password);
    await expect(page.getByTestId('cell-A1')).toBeVisible();
    await expect(page.getByTestId('current-role')).toHaveText(ROLE_LABEL[role]);
    await page.context().storageState({ path: storageStatePath(role) });
  });
}
