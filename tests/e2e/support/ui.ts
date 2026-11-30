import { expect, type Page } from '@playwright/test';

/** Signs in through the real login form. */
export async function signIn(page: Page, username: string, password: string) {
  await page.goto('/login');
  await page.getByLabel('Username').fill(username);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
}

export const cell = (page: Page, code: string) => page.getByTestId(`cell-${code}`);

export async function expectCellState(page: Page, code: string, state: 'free' | 'occupied' | 'transfer', timeout?: number) {
  await expect(cell(page, code)).toHaveAttribute('data-state', state, { timeout });
}

/** Fills the Load dialog (destination is left as pre-selected unless given). */
export async function fillLoadForm(
  page: Page,
  values: { pallet_number: string; barcode: string; product_name: string; quantity: number | string },
) {
  const dialog = page.getByRole('dialog', { name: 'Load pallet' });
  await dialog.getByLabel('Pallet number').fill(values.pallet_number);
  await dialog.getByLabel('Barcode').fill(values.barcode);
  await dialog.getByLabel('Item / product name').fill(values.product_name);
  await dialog.getByLabel('Quantity').fill(String(values.quantity));
  return dialog;
}
