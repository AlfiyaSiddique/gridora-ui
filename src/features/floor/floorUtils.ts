import type { Location } from '../../api/types';

export const COLUMNS = ['A', 'B', 'C', 'D', 'E'] as const;
export const ROWS = [1, 2, 3, 4, 5] as const;

export type CellState = 'transfer' | 'free' | 'occupied';

export const cellState = (location: Location): CellState =>
  location.kind === 'TRANSFER' ? 'transfer' : location.pallet ? 'occupied' : 'free';

/**
 * Shuttle travel distance from the transfer point A1, measured in grid steps
 * (Manhattan distance). Used to suggest the closest free location on Load.
 */
export function distanceFromTransfer(code: string) {
  return COLUMNS.indexOf(code[0] as (typeof COLUMNS)[number]) + (Number(code.slice(1)) - 1);
}

export function freeLocationsByDistance(locations: Location[]) {
  return locations
    .filter((location) => cellState(location) === 'free')
    .sort((a, b) => distanceFromTransfer(a.code) - distanceFromTransfer(b.code) || a.code.localeCompare(b.code));
}

/** Locate search: matches a location code exactly, or pallet number / barcode / product as a substring. */
export function matchesQuery(location: Location, rawQuery: string) {
  const query = rawQuery.trim().toLowerCase();
  if (!query) return false;
  if (location.code.toLowerCase() === query) return true;
  const pallet = location.pallet;
  return Boolean(
    pallet &&
      [pallet.pallet_number, pallet.barcode, pallet.product_name].some((value) => value.toLowerCase().includes(query)),
  );
}

const MOVES: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

/** Location code reached from ``code`` with an arrow key, or null at the edge of the floor. */
export function neighbour(code: string, key: string): string | null {
  const move = MOVES[key];
  if (!move) return null;
  const column = COLUMNS.indexOf(code[0] as (typeof COLUMNS)[number]) + move[0];
  const row = Number(code.slice(1)) + move[1];
  if (column < 0 || column >= COLUMNS.length || row < 1 || row > ROWS.length) return null;
  return `${COLUMNS[column]}${row}`;
}

export function describeLocation(location: Location) {
  const state = cellState(location);
  if (state === 'transfer') return `${location.code}, transfer point`;
  if (state === 'free') return `${location.code}, free storage location`;
  const pallet = location.pallet!;
  return `${location.code}, occupied by pallet ${pallet.pallet_number}, ${pallet.product_name}`;
}
