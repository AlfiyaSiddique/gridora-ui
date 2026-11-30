// Injected by vite.config.ts from VITE_API_BASE_URL / API_BASE_URL / REACT_APP_API_BASE_URL.
declare const __API_BASE_URL__: string;

export const API_BASE_URL = __API_BASE_URL__;

/** How often the floor map re-reads the warehouse. Keeps cross-session changes visible well within 5 s. */
export const WAREHOUSE_POLL_MS = 2500;
/** Slower polling for secondary pages (dashboard, shuttle). */
export const SECONDARY_POLL_MS = 5000;
