import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';

import { expect, type APIRequestContext } from '@playwright/test';

import type { Location, Pallet, User, WarehouseSnapshot } from '../../../src/api/types';
import { API_BASE_URL, storageStatePath, type RoleName } from './env';

/**
 * Direct API access for arranging data and asserting persisted state.
 * Tokens are taken from the storage state written by auth.setup.ts, so
 * helpers do not spend extra logins (the login endpoint is rate limited).
 */
export function tokenFor(role: RoleName): string {
  const state = JSON.parse(readFileSync(storageStatePath(role), 'utf8'));
  const entry = state.origins
    .flatMap((origin: { localStorage: { name: string; value: string }[] }) => origin.localStorage)
    .find((item: { name: string }) => item.name === 'gridora.token');
  if (!entry) throw new Error(`No saved token for ${role}; did the setup project run?`);
  return entry.value;
}

export class Api {
  constructor(
    private readonly request: APIRequestContext,
    private readonly token: string | null,
  ) {}

  static as(request: APIRequestContext, role: RoleName) {
    return new Api(request, tokenFor(role));
  }

  private headers(): Record<string, string> {
    return this.token ? { Authorization: `Token ${this.token}` } : {};
  }

  get(path: string) {
    return this.request.get(`${API_BASE_URL}${path}`, { headers: this.headers() });
  }

  post(path: string, data?: unknown) {
    return this.request.post(`${API_BASE_URL}${path}`, { headers: this.headers(), data });
  }

  patch(path: string, data: unknown) {
    return this.request.patch(`${API_BASE_URL}${path}`, { headers: this.headers(), data });
  }

  async warehouse(): Promise<WarehouseSnapshot> {
    const response = await this.get('/api/warehouse/');
    expect(response.status()).toBe(200);
    return response.json();
  }

  async location(code: string): Promise<Location> {
    const snapshot = await this.warehouse();
    return snapshot.locations.find((location) => location.code === code)!;
  }

  /** Free storage locations right now; fails loudly if the floor is full. */
  async freeLocations(count = 1): Promise<string[]> {
    const free = (await this.warehouse()).locations
      .filter((location) => location.kind === 'STORAGE' && !location.pallet)
      .map((location) => location.code);
    expect(free.length, 'tests need free storage locations').toBeGreaterThanOrEqual(count);
    return free.slice(0, count);
  }

  async occupiedLocation(): Promise<Location> {
    const occupied = (await this.warehouse()).locations.find((location) => location.pallet);
    expect(occupied, 'tests need at least one occupied location').toBeTruthy();
    return occupied!;
  }

  async load(location: string, overrides: Partial<Record<string, unknown>> = {}): Promise<Pallet> {
    const response = await this.post('/api/pallets/', { ...uniquePallet(), location, ...overrides });
    expect(response.status(), await response.text()).toBe(201);
    return response.json();
  }

  /** Best-effort cleanup: ignores "already unloaded". */
  async unloadQuietly(palletId: number | undefined) {
    if (palletId !== undefined) await this.post(`/api/pallets/${palletId}/unload/`);
  }

  async createUser(role: 'TECHNICIAN' | 'AUDITOR', password: string): Promise<User> {
    const response = await this.post('/api/users/', { username: uniqueName('e2e_user'), role, password });
    expect(response.status(), await response.text()).toBe(201);
    return response.json();
  }
}

let counter = 0;
const stamp = () => `${Date.now().toString(36)}${(counter++).toString(36)}`.toUpperCase();

export const uniqueName = (prefix: string) => `${prefix}_${stamp().toLowerCase()}`;

/** Valid, unique Load payload (pallet numbers/barcodes must be unique among in-stock pallets). */
export function uniquePallet() {
  const id = stamp();
  return {
    pallet_number: `E2E-${id}`.slice(0, 20),
    barcode: `E2E${id}`.slice(0, 32),
    product_name: `E2E test goods ${id}`,
    quantity: 42,
  };
}

/** Random, so it can never resemble a generated username (Django's similarity validator would reject it). */
export const strongPassword = () => `Pw!${randomBytes(12).toString('base64url')}`;
