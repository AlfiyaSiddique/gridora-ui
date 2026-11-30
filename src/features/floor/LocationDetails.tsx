import { Badge, Button, Group, Stack, Text, ThemeIcon, Title } from '@mantine/core';
import type { ReactNode } from 'react';

import { IconArrowsExchange, IconCircleDashed, IconClick, IconPackage, IconTruckLoading, IconTruckReturn } from '../../components/icons';
import type { Location, Pallet } from '../../api/types';
import { EmptyState } from '../../components/StateViews';
import { formatDateTime, formatDuration, formatNumber, formatRelative } from '../../lib/format';
import classes from './Floor.module.css';
import { cellState } from './floorUtils';

interface LocationDetailsProps {
  location: Location | null;
  canOperate: boolean;
  onLoadHere: (code: string) => void;
  onUnload: (pallet: Pallet) => void;
}

function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className={classes.detailRow}>
      <Text size="sm" c="dimmed">
        {label}
      </Text>
      <Text size="sm" fw={500} ta="right" style={{ overflowWrap: 'anywhere' }}>
        {children}
      </Text>
    </div>
  );
}

/** Inspector for the selected location. Reads from the live snapshot, so it updates when another session changes it. */
export function LocationDetails({ location, canOperate, onLoadHere, onUnload }: LocationDetailsProps) {
  if (!location) {
    return (
      <EmptyState icon={<IconClick size={22} />} title="Select a location">
        Choose a cell on the floor map to see its pallet and available actions.
      </EmptyState>
    );
  }

  const state = cellState(location);

  if (state === 'transfer') {
    return (
      <Stack gap="sm" data-testid="location-details">
        <Group gap="sm">
          <ThemeIcon color="yellow" variant="light" size={40} radius="md">
            <IconArrowsExchange size={22} />
          </ThemeIcon>
          <div>
            <Title order={4} ff="monospace">
              {location.code}
            </Title>
            <Text size="sm" c="dimmed">
              Transfer point
            </Text>
          </div>
        </Group>
        <Text size="sm">
          Pallets are palletised here before the shuttle moves them into storage, and unloaded pallets return here
          before leaving the warehouse. A1 never holds stock.
        </Text>
      </Stack>
    );
  }

  if (state === 'free') {
    return (
      <Stack gap="sm" data-testid="location-details">
        <Group gap="sm">
          <ThemeIcon color="green" variant="light" size={40} radius="md">
            <IconCircleDashed size={22} />
          </ThemeIcon>
          <div>
            <Title order={4} ff="monospace">
              {location.code}
            </Title>
            <Badge color="green" variant="light">
              Free
            </Badge>
          </div>
        </Group>
        <Text size="sm" c="dimmed">
          This storage location is empty and can receive a pallet.
        </Text>
        {canOperate && (
          <Button leftSection={<IconTruckLoading size={18} />} onClick={() => onLoadHere(location.code)}>
            Load a pallet here
          </Button>
        )}
      </Stack>
    );
  }

  const pallet = location.pallet!;
  return (
    <Stack gap="sm" data-testid="location-details">
      <Group gap="sm" wrap="nowrap">
        <ThemeIcon color="red" variant="light" size={40} radius="md">
          <IconPackage size={22} />
        </ThemeIcon>
        <div style={{ minWidth: 0 }}>
          <Group gap={8}>
            <Title order={4} ff="monospace">
              {location.code}
            </Title>
            <Badge color="red" variant="light">
              Occupied
            </Badge>
          </Group>
          <Text size="sm" c="dimmed" truncate>
            {pallet.product_name}
          </Text>
        </div>
      </Group>
      <div>
        <DetailRow label="Pallet number">
          <Text span ff="monospace" fw={600} data-testid="detail-pallet-number">
            {pallet.pallet_number}
          </Text>
        </DetailRow>
        <DetailRow label="Barcode">
          <Text span ff="monospace">
            {pallet.barcode}
          </Text>
        </DetailRow>
        <DetailRow label="Product">{pallet.product_name}</DetailRow>
        <DetailRow label="Quantity">{formatNumber(pallet.quantity)}</DetailRow>
        <DetailRow label="Loaded">
          <span title={formatDateTime(pallet.loaded_at)}>{formatRelative(pallet.loaded_at)}</span>
        </DetailRow>
        <DetailRow label="Loaded by">{pallet.loaded_by}</DetailRow>
        <DetailRow label="In stock for">{formatDuration(pallet.loaded_at)}</DetailRow>
      </div>
      {canOperate && (
        <Button
          color="red"
          variant="light"
          leftSection={<IconTruckReturn size={18} />}
          onClick={() => onUnload(pallet)}
        >
          Unload to A1
        </Button>
      )}
    </Stack>
  );
}
