import { Group, Text, Tooltip } from '@mantine/core';
import { useEffect, useState } from 'react';

import { useWarehouse } from '../api/hooks';
import classes from './AppLayout.module.css';

/**
 * Shows whether the floor data is live. It reads the same polled query as
 * the map (TanStack Query de-duplicates the request), so "synced Ns ago" is
 * the real age of what the user is looking at.
 */
export function LiveIndicator() {
  const { dataUpdatedAt, isError } = useWarehouse();
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const age = dataUpdatedAt ? Math.max(0, Math.round((now - dataUpdatedAt) / 1000)) : null;
  const stale = isError || age === null || age > 15;
  const label = isError ? 'Offline · retrying' : age === null ? 'Connecting…' : `Live · synced ${age}s ago`;

  return (
    <Tooltip label="The floor refreshes automatically every few seconds while this tab is open.">
      <Group gap={8} wrap="nowrap" className={classes.live} data-stale={stale} aria-live="off">
        <span className={classes.liveDot} />
        <Text size="xs" fw={500} visibleFrom="xs">
          {label}
        </Text>
      </Group>
    </Tooltip>
  );
}
