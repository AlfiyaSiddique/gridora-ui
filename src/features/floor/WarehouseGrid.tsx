import { Text } from '@mantine/core';
import type { KeyboardEvent } from 'react';

import { IconArrowsExchange, IconCircleDashed, IconPackage } from '../../components/icons';
import type { Location } from '../../api/types';
import classes from './Floor.module.css';
import { cellState, COLUMNS, describeLocation, matchesQuery, neighbour, ROWS } from './floorUtils';

interface WarehouseGridProps {
  locations: Location[];
  selectedCode: string | null;
  onSelect: (code: string) => void;
  query: string;
}

/**
 * The 5x5 floor. Each cell is a real <button> (keyboard and screen-reader
 * friendly) and never relies on colour alone: free cells say "Free",
 * occupied cells show the pallet number and a box icon, A1 says "Transfer".
 * Arrow keys move focus and selection between neighbouring cells.
 */
export function WarehouseGrid({ locations, selectedCode, onSelect, query }: WarehouseGridProps) {
  const byCode = new Map(locations.map((location) => [location.code, location]));
  const searching = query.trim().length > 0;

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const current = (event.target as HTMLElement).dataset.code;
    const next = current && neighbour(current, event.key);
    if (!next) return;
    event.preventDefault();
    onSelect(next);
    event.currentTarget.querySelector<HTMLButtonElement>(`[data-code="${next}"]`)?.focus();
  };

  return (
    <div className={classes.floor} role="group" aria-label="Warehouse floor, columns A to E, rows 1 to 5" onKeyDown={handleKeyDown}>
      <span />
      {COLUMNS.map((column) => (
        <span key={column} className={classes.axis} aria-hidden="true">
          {column}
        </span>
      ))}
      {ROWS.map((row) => [
        <span key={`row-${row}`} className={classes.axis} aria-hidden="true">
          {row}
        </span>,
        ...COLUMNS.map((column) => {
          const location = byCode.get(`${column}${row}`);
          if (!location) return <span key={`${column}${row}`} />;
          const isMatch = searching && matchesQuery(location, query);
          return (
            <GridCell
              key={location.code}
              location={location}
              selected={selectedCode === location.code}
              match={isMatch}
              dimmed={searching && !isMatch}
              onSelect={onSelect}
            />
          );
        }),
      ])}
    </div>
  );
}

interface GridCellProps {
  location: Location;
  selected: boolean;
  match: boolean;
  dimmed: boolean;
  onSelect: (code: string) => void;
}

function GridCell({ location, selected, match, dimmed, onSelect }: GridCellProps) {
  const state = cellState(location);
  return (
    <button
      type="button"
      className={classes.cell}
      data-code={location.code}
      data-state={state}
      data-match={match || undefined}
      data-dimmed={dimmed || undefined}
      data-testid={`cell-${location.code}`}
      aria-pressed={selected}
      aria-label={describeLocation(location)}
      onClick={() => onSelect(location.code)}
    >
      <span className={classes.code}>{location.code}</span>
      <span className={classes.cellBody}>
        {state === 'transfer' && (
          <>
            <IconArrowsExchange className={classes.cellIcon} aria-hidden="true" />
            <Text span className={classes.stateText}>
              Transfer
            </Text>
          </>
        )}
        {state === 'free' && (
          <>
            <IconCircleDashed className={classes.cellIcon} aria-hidden="true" />
            <Text span className={classes.stateText}>
              Free
            </Text>
          </>
        )}
        {state === 'occupied' && (
          <>
            <IconPackage className={classes.cellIcon} aria-hidden="true" />
            <Text span className={classes.palletNumber}>
              {location.pallet!.pallet_number}
            </Text>
            <Text span className={classes.product}>
              {location.pallet!.product_name}
            </Text>
          </>
        )}
      </span>
    </button>
  );
}
