import { Button, Card, CloseButton, Drawer, Progress, SimpleGrid, Stack, Text, TextInput } from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';
import { useState } from 'react';

import { IconSearch, IconTruckLoading } from '../../components/icons';
import { useWarehouse } from '../../api/hooks';
import type { Pallet, Summary } from '../../api/types';
import { useAuth } from '../../auth/AuthProvider';
import { can } from '../../auth/roles';
import { PageHeader } from '../../components/PageHeader';
import { ErrorState, SectionLoader } from '../../components/StateViews';
import classes from './Floor.module.css';
import { matchesQuery } from './floorUtils';
import { Legend } from './Legend';
import { LoadPalletModal } from './LoadPalletModal';
import { LocationDetails } from './LocationDetails';
import { UnloadPalletModal } from './UnloadPalletModal';
import { WarehouseGrid } from './WarehouseGrid';

function SummaryStrip({ summary }: { summary: Summary }) {
  return (
    <SimpleGrid cols={{ base: 3 }} spacing={{ base: 'xs', sm: 'md' }} mb="lg">
      <Card padding="md">
        <Text size="xs" c="dimmed" tt="uppercase" fw={600}>
          Occupied
        </Text>
        <Text fz={{ base: 22, sm: 28 }} fw={700} c="red.7" data-testid="summary-occupied">
          {summary.occupied}
        </Text>
      </Card>
      <Card padding="md">
        <Text size="xs" c="dimmed" tt="uppercase" fw={600}>
          Free
        </Text>
        <Text fz={{ base: 22, sm: 28 }} fw={700} c="green.8" data-testid="summary-free">
          {summary.free}
        </Text>
      </Card>
      <Card padding="md">
        <Text size="xs" c="dimmed" tt="uppercase" fw={600}>
          Utilisation
        </Text>
        <Text fz={{ base: 22, sm: 28 }} fw={700}>
          {summary.utilization_percent}%
        </Text>
        <Progress value={summary.utilization_percent} color="red" size="sm" mt={4} aria-label="Utilisation" />
      </Card>
    </SimpleGrid>
  );
}

export function FloorPage() {
  const { user } = useAuth();
  const warehouse = useWarehouse();
  const isDesktop = useMediaQuery('(min-width: 62em)', true, { getInitialValueInEffect: false });
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [loadTarget, setLoadTarget] = useState<{ preset: string | null } | null>(null);
  const [unloadPallet, setUnloadPallet] = useState<Pallet | null>(null);

  const canOperate = Boolean(user && can.operateStock(user.role));

  if (warehouse.isPending) return <SectionLoader label="Loading the floor…" />;
  if (warehouse.isError)
    return <ErrorState title="Couldn’t load the floor" error={warehouse.error} onRetry={() => warehouse.refetch()} />;

  const { locations, summary } = warehouse.data;
  const selected = locations.find((location) => location.code === selectedCode) ?? null;
  const matchCount = query.trim() ? locations.filter((location) => matchesQuery(location, query)).length : 0;

  const details = (
    <LocationDetails
      location={selected}
      canOperate={canOperate}
      onLoadHere={(code) => setLoadTarget({ preset: code })}
      onUnload={setUnloadPallet}
    />
  );

  return (
    <>
      <PageHeader
        title="Floor map"
        description="5 × 5 floor · A1 transfer point · 24 storage locations"
        actions={
          canOperate && (
            <Button leftSection={<IconTruckLoading size={18} />} onClick={() => setLoadTarget({ preset: null })}>
              Load pallet
            </Button>
          )
        }
      />

      <SummaryStrip summary={summary} />

      <div className={classes.layout}>
        <Card>
          <Stack gap="md">
            <TextInput
              aria-label="Locate a pallet"
              placeholder="Locate by pallet number, barcode, product or location…"
              leftSection={<IconSearch size={16} />}
              value={query}
              onChange={(event) => setQuery(event.currentTarget.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  const first = locations.find((location) => matchesQuery(location, query));
                  if (first) setSelectedCode(first.code);
                }
                if (event.key === 'Escape') setQuery('');
              }}
              rightSection={query ? <CloseButton size="sm" aria-label="Clear search" onClick={() => setQuery('')} /> : null}
            />
            {query.trim() && (
              <Text size="xs" c="dimmed" role="status" mt={-8}>
                {matchCount === 0 ? 'No matching pallet on the floor.' : `${matchCount} matching location${matchCount === 1 ? '' : 's'} highlighted. Press Enter to select the first.`}
              </Text>
            )}
            <WarehouseGrid locations={locations} selectedCode={selectedCode} onSelect={setSelectedCode} query={query} />
            <Legend />
          </Stack>
        </Card>

        {isDesktop ? (
          <Card className={classes.detailsPanel} aria-live="polite">
            {details}
          </Card>
        ) : (
          <Drawer
            opened={selected !== null}
            onClose={() => setSelectedCode(null)}
            position="bottom"
            title={<Text fw={600}>Location details</Text>}
            radius="lg"
            styles={{ content: { height: 'auto', maxHeight: '85dvh' } }}
          >
            {details}
          </Drawer>
        )}
      </div>

      <LoadPalletModal
        opened={loadTarget !== null}
        presetLocation={loadTarget?.preset ?? null}
        locations={locations}
        onClose={() => setLoadTarget(null)}
        onLoaded={(pallet) => setSelectedCode(isDesktop ? pallet.location : null)}
      />
      <UnloadPalletModal pallet={unloadPallet} onClose={() => setUnloadPallet(null)} />
    </>
  );
}
