import { API_BASE_URL } from '../config';
import type {
  CreateUserInput,
  Dashboard,
  LoadPalletInput,
  Movement,
  Pallet,
  Shuttle,
  UpdateUserInput,
  User,
  WarehouseSnapshot,
} from './types';

const TOKEN_KEY = 'gridora.token';

/** The API token lives in localStorage so a reload keeps the user signed in. */
export const tokenStore = {
  key: TOKEN_KEY,
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

/** Every failed request becomes an ApiError mirroring the backend's error envelope. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly fieldErrors: Record<string, string[]> = {},
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export const isApiError = (error: unknown): error is ApiError => error instanceof ApiError;

let unauthorizedHandler: (() => void) | null = null;

/** Registered by AuthProvider: called when a request with a token gets 401 (expired/revoked session). */
export function onUnauthorized(handler: (() => void) | null) {
  unauthorizedHandler = handler;
}

async function request<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const token = tokenStore.get();
  if (token) headers.Authorization = `Token ${token}`;

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'network', 'Cannot reach the Gridora server. Check your connection and try again.');
  }

  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401 && token) unauthorizedHandler?.();
    throw new ApiError(
      response.status,
      data?.code ?? 'error',
      data?.detail ?? `Request failed with status ${response.status}.`,
      data?.errors ?? {},
    );
  }
  return data as T;
}

export const api = {
  login: (username: string, password: string) =>
    request<{ token: string; user: User }>('/api/auth/login/', 'POST', { username, password }),
  logout: () => request<void>('/api/auth/logout/', 'POST'),
  me: () => request<User>('/api/auth/me/'),

  warehouse: () => request<WarehouseSnapshot>('/api/warehouse/'),
  loadPallet: (input: LoadPalletInput) => request<Pallet>('/api/pallets/', 'POST', input),
  unloadPallet: (palletId: number) => request<Pallet>(`/api/pallets/${palletId}/unload/`, 'POST'),

  dashboard: () => request<Dashboard>('/api/dashboard/'),
  movements: (limit = 25) => request<Movement[]>(`/api/movements/?limit=${limit}`),
  shuttle: () => request<Shuttle>('/api/shuttle/'),

  users: () => request<User[]>('/api/users/'),
  createUser: (input: CreateUserInput) => request<User>('/api/users/', 'POST', input),
  updateUser: (id: number, input: UpdateUserInput) => request<User>(`/api/users/${id}/`, 'PATCH', input),
  setPassword: (id: number, password: string) =>
    request<void>(`/api/users/${id}/set-password/`, 'POST', { password }),
};
