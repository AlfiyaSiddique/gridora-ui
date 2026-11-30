// Shapes returned by the Gridora API (see backend serializers).

export type Role = 'ADMIN' | 'AUDITOR' | 'TECHNICIAN';

export interface User {
  id: number;
  username: string;
  first_name: string;
  last_name: string;
  role: Role;
  is_active: boolean;
  last_login: string | null;
  date_joined: string;
}

export interface Pallet {
  id: number;
  pallet_number: string;
  barcode: string;
  product_name: string;
  quantity: number;
  location: string;
  loaded_at: string;
  loaded_by: string;
  unloaded_at: string | null;
  unloaded_by: string | null;
}

export interface Location {
  code: string;
  column: string;
  row: number;
  kind: 'TRANSFER' | 'STORAGE';
  pallet: Pallet | null;
}

export interface Summary {
  capacity: number;
  occupied: number;
  free: number;
  utilization_percent: number;
}

export interface WarehouseSnapshot {
  transfer_point: string;
  locations: Location[];
  summary: Summary;
  generated_at: string;
}

export interface HistoryDay {
  date: string;
  occupied: number;
  free: number;
  loads: number;
  unloads: number;
  is_today: boolean;
}

export interface Dashboard extends Summary {
  units_in_stock: number;
  oldest_pallet: Pallet | null;
  history: HistoryDay[];
  history_definition: string;
  time_zone: string;
}

export interface Movement {
  pallet_id: number;
  kind: 'LOAD' | 'UNLOAD';
  at: string;
  actor: string;
  location: string;
  pallet_number: string;
  product_name: string;
  quantity: number;
}

export interface Shuttle {
  identifier: string;
  status: 'IDLE' | 'BUSY' | 'CHARGING' | 'MAINTENANCE' | 'OFFLINE';
  battery_percent: number;
  updated_at: string;
}

export interface LoadPalletInput {
  pallet_number: string;
  barcode: string;
  product_name: string;
  quantity: number;
  location: string;
}

export interface CreateUserInput {
  username: string;
  first_name: string;
  last_name: string;
  role: Exclude<Role, 'ADMIN'>;
  password: string;
}

export type UpdateUserInput = Partial<Pick<User, 'first_name' | 'last_name' | 'is_active'>> & {
  role?: Exclude<Role, 'ADMIN'>;
};
