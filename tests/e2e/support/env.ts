import { existsSync, readFileSync } from 'node:fs';

/**
 * Test configuration comes from the environment (the evaluator supplies it).
 * For local runs, an optional, git-ignored `.env.e2e` file fills in values
 * that are not already set in the shell.
 */
if (existsSync('.env.e2e')) {
  for (const line of readFileSync('.env.e2e', 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (match && process.env[match[1]] === undefined) process.env[match[1]] = match[2];
  }
}

export type RoleName = 'admin' | 'auditor' | 'technician';
export const ROLES: RoleName[] = ['admin', 'auditor', 'technician'];

export const API_BASE_URL = (
  process.env.API_BASE_URL ||
  process.env.VITE_API_BASE_URL ||
  process.env.REACT_APP_API_BASE_URL ||
  'http://127.0.0.1:8000'
).replace(/\/+$/, '');

export function credentials(role: RoleName) {
  const prefix = `EVAL_${role.toUpperCase()}`;
  const username = process.env[`${prefix}_USERNAME`] || `demo_${role}`;
  const password = process.env[`${prefix}_PASSWORD`];
  if (!password) {
    throw new Error(`${prefix}_PASSWORD is not set. Export the EVAL_* variables used to seed the API (see README).`);
  }
  return { username, password };
}

export const storageStatePath = (role: RoleName) => `playwright/.auth/${role}.json`;
