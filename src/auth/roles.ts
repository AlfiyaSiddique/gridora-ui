import type { Role } from '../api/types';

/**
 * UI capabilities per role. These mirror the backend permission classes
 * (accounts/permissions.py), which remain the real enforcement: the UI only
 * hides actions a role cannot perform.
 */
export const can = {
  operateStock: (role: Role) => role === 'ADMIN' || role === 'TECHNICIAN',
  audit: (role: Role) => role === 'ADMIN' || role === 'AUDITOR',
  manageUsers: (role: Role) => role === 'ADMIN',
};

export type Capability = keyof typeof can;

export const ROLE_LABEL: Record<Role, string> = {
  ADMIN: 'Admin',
  AUDITOR: 'Auditor',
  TECHNICIAN: 'Technician',
};

export const ROLE_COLOR: Record<Role, string> = {
  ADMIN: 'brand',
  AUDITOR: 'cyan',
  TECHNICIAN: 'orange',
};
