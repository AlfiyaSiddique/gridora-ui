import { Group, Text } from '@mantine/core';

import classes from './Floor.module.css';
import type { CellState } from './floorUtils';

const ITEMS: { state: CellState; label: string }[] = [
  { state: 'free', label: 'Free storage' },
  { state: 'occupied', label: 'Occupied storage' },
  { state: 'transfer', label: 'A1 · transfer point' },
];

export function Legend() {
  return (
    <Group gap="lg" justify="center" component="ul" aria-label="Map legend" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
      {ITEMS.map((item) => (
        <Group key={item.state} gap={8} component="li" wrap="nowrap">
          <span className={classes.swatch} data-state={item.state} aria-hidden="true" />
          <Text size="sm" c="ink.6">
            {item.label}
          </Text>
        </Group>
      ))}
    </Group>
  );
}
