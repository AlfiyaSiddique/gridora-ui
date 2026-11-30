import { CloseButton, Group, Table, Text, TextInput } from '@mantine/core';
import { useState } from 'react';

import { IconPackages, IconSearch } from '../../components/icons';
import type { Location } from '../../api/types';
import { EmptyState } from '../../components/StateViews';
import { formatDateTime, formatDuration, formatNumber } from '../../lib/format';
import { matchesQuery } from '../floor/floorUtils';

/** Every pallet currently in stock, ordered by location, with dwell time for inspection. */
export function InventoryTable({ locations }: { locations: Location[] }) {
  const [query, setQuery] = useState('');
  const stocked = locations.filter((location) => location.pallet);
  const rows = query.trim() ? stocked.filter((location) => matchesQuery(location, query)) : stocked;

  return (
    <>
      <Group justify="space-between" mb="sm" wrap="wrap" gap="sm">
        <Text size="sm" c="dimmed">
          {stocked.length} pallets in stock
        </Text>
        <TextInput
          size="xs"
          w={260}
          placeholder="Filter by pallet, barcode, product…"
          aria-label="Filter inventory"
          leftSection={<IconSearch size={14} />}
          value={query}
          onChange={(event) => setQuery(event.currentTarget.value)}
          rightSection={query ? <CloseButton size="xs" aria-label="Clear filter" onClick={() => setQuery('')} /> : null}
        />
      </Group>
      {rows.length === 0 ? (
        <EmptyState icon={<IconPackages size={22} />} title={stocked.length ? 'No pallets match' : 'The warehouse is empty'}>
          {stocked.length ? 'Try a different pallet number, barcode or product.' : 'Loaded pallets will appear here.'}
        </EmptyState>
      ) : (
        <Table.ScrollContainer minWidth={760}>
          <Table striped highlightOnHover verticalSpacing="xs" data-testid="inventory-table">
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Location</Table.Th>
                <Table.Th>Pallet</Table.Th>
                <Table.Th>Barcode</Table.Th>
                <Table.Th>Product</Table.Th>
                <Table.Th ta="right">Qty</Table.Th>
                <Table.Th>Loaded</Table.Th>
                <Table.Th>By</Table.Th>
                <Table.Th ta="right">In stock</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {rows.map(({ code, pallet }) => (
                <Table.Tr key={code}>
                  <Table.Td ff="monospace" fw={600}>
                    {code}
                  </Table.Td>
                  <Table.Td ff="monospace">{pallet!.pallet_number}</Table.Td>
                  <Table.Td ff="monospace" c="dimmed">
                    {pallet!.barcode}
                  </Table.Td>
                  <Table.Td>{pallet!.product_name}</Table.Td>
                  <Table.Td ta="right">{formatNumber(pallet!.quantity)}</Table.Td>
                  <Table.Td>{formatDateTime(pallet!.loaded_at)}</Table.Td>
                  <Table.Td>{pallet!.loaded_by}</Table.Td>
                  <Table.Td ta="right">{formatDuration(pallet!.loaded_at)}</Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      )}
    </>
  );
}
