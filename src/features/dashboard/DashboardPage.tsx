import { Card, Grid, Group, ScrollArea, SimpleGrid, Text, ThemeIcon, Title } from '@mantine/core';
import type { ReactNode } from 'react';

import { IconBox, IconCircleDashed, IconClockHour4, IconGauge, IconInfoCircle, IconPackage } from '../../components/icons';
import { useDashboard, useWarehouse } from '../../api/hooks';
import { PageHeader } from '../../components/PageHeader';
import { ErrorState, SectionLoader } from '../../components/StateViews';
import { formatDuration, formatNumber } from '../../lib/format';
import { ActivityFeed } from './ActivityFeed';
import { InventoryTable } from './InventoryTable';
import { OccupancyChart } from './OccupancyChart';

function StatCard({ label, value, hint, icon, color, testId }: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon: ReactNode;
  color: string;
  testId?: string;
}) {
  return (
    <Card padding="md">
      <Group justify="space-between" align="flex-start" wrap="nowrap">
        <div style={{ minWidth: 0 }}>
          <Text size="xs" c="dimmed" tt="uppercase" fw={600}>
            {label}
          </Text>
          <Text fz={26} fw={700} lh={1.3} data-testid={testId} truncate>
            {value}
          </Text>
          {hint && (
            <Text size="xs" c="dimmed" truncate>
              {hint}
            </Text>
          )}
        </div>
        <ThemeIcon variant="light" color={color} size={38} radius="md">
          {icon}
        </ThemeIcon>
      </Group>
    </Card>
  );
}

export function DashboardPage() {
  const dashboard = useDashboard();
  const warehouse = useWarehouse();

  if (dashboard.isPending) return <SectionLoader label="Loading dashboard…" />;
  if (dashboard.isError)
    return <ErrorState title="Couldn’t load the dashboard" error={dashboard.error} onRetry={() => dashboard.refetch()} />;

  const data = dashboard.data;
  const oldest = data.oldest_pallet;

  return (
    <>
      <PageHeader title="Audit dashboard" description="Read-only view of occupancy, stock and movement history" />

      <SimpleGrid cols={{ base: 2, md: 4 }} spacing={{ base: 'xs', sm: 'md' }} mb="lg">
        <StatCard label="Occupied" value={data.occupied} hint={`of ${data.capacity} storage locations`} icon={<IconPackage size={20} />} color="red" testId="stat-occupied" />
        <StatCard label="Free" value={data.free} hint="ready to receive a pallet" icon={<IconCircleDashed size={20} />} color="green" testId="stat-free" />
        <StatCard label="Utilisation" value={`${data.utilization_percent}%`} hint={`${formatNumber(data.units_in_stock)} units in stock`} icon={<IconGauge size={20} />} color="brand" />
        <StatCard
          label="Oldest pallet"
          value={oldest ? formatDuration(oldest.loaded_at) : '—'}
          hint={oldest ? `${oldest.pallet_number} at ${oldest.location}` : 'no stock'}
          icon={<IconClockHour4 size={20} />}
          color="orange"
        />
      </SimpleGrid>

      <Grid gap="lg">
        <Grid.Col span={{ base: 12, lg: 8 }}>
          <Card h="100%">
            <Title order={4}>Occupancy · last 7 days</Title>
            <Text size="sm" c="dimmed" mb="md">
              Occupied vs free storage locations per day
            </Text>
            <OccupancyChart history={data.history} />
            <Group gap={6} mt="sm" wrap="nowrap" align="flex-start">
              <IconInfoCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} color="var(--mantine-color-dimmed)" />
              <Text size="xs" c="dimmed" data-testid="history-definition">
                {data.history_definition} Days follow the {data.time_zone} calendar.
              </Text>
            </Group>
          </Card>
        </Grid.Col>
        <Grid.Col span={{ base: 12, lg: 4 }}>
          <Card h="100%">
            <Title order={4} mb="md">
              Recent movements
            </Title>
            <ScrollArea.Autosize mah={460} offsetScrollbars>
              <ActivityFeed />
            </ScrollArea.Autosize>
          </Card>
        </Grid.Col>
        <Grid.Col span={12}>
          <Card>
            <Group gap="xs" mb="xs">
              <IconBox size={20} />
              <Title order={4}>Inventory</Title>
            </Group>
            {warehouse.data ? <InventoryTable locations={warehouse.data.locations} /> : <SectionLoader label="Loading inventory…" />}
          </Card>
        </Grid.Col>
      </Grid>
    </>
  );
}
