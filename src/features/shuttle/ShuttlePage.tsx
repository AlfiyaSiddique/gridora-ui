import { Badge, Card, Group, RingProgress, SimpleGrid, Stack, Text, ThemeIcon, Title } from '@mantine/core';

import { IconBattery2, IconForklift, IconInfoCircle } from '../../components/icons';
import { isApiError } from '../../api/client';
import { useShuttle } from '../../api/hooks';
import type { Shuttle } from '../../api/types';
import { PageHeader } from '../../components/PageHeader';
import { EmptyState, ErrorState, SectionLoader } from '../../components/StateViews';
import { formatDateTime, formatRelative } from '../../lib/format';

const STATUS: Record<Shuttle['status'], { label: string; color: string; hint: string }> = {
  IDLE: { label: 'Idle', color: 'green', hint: 'Ready for the next transfer.' },
  BUSY: { label: 'Busy', color: 'blue', hint: 'Currently moving a pallet.' },
  CHARGING: { label: 'Charging', color: 'yellow', hint: 'Docked at the charger.' },
  MAINTENANCE: { label: 'Maintenance', color: 'orange', hint: 'Taken out of service for maintenance.' },
  OFFLINE: { label: 'Offline', color: 'gray', hint: 'Not reporting.' },
};

const batteryColor = (percent: number) => (percent >= 50 ? 'green' : percent >= 20 ? 'yellow' : 'red');

export function ShuttlePage() {
  const shuttle = useShuttle();

  if (shuttle.isPending) return <SectionLoader label="Loading shuttle status…" />;
  if (shuttle.isError) {
    if (isApiError(shuttle.error) && shuttle.error.status === 404)
      return (
        <EmptyState icon={<IconForklift size={22} />} title="No shuttle registered">
          Run the seed command on the API to register the demo shuttle.
        </EmptyState>
      );
    return <ErrorState title="Couldn’t load the shuttle" error={shuttle.error} onRetry={() => shuttle.refetch()} />;
  }

  const { identifier, status, battery_percent, updated_at } = shuttle.data;
  const meta = STATUS[status];

  return (
    <>
      <PageHeader title="Shuttle" description="The shuttle moving pallets between A1 and storage locations" />
      <SimpleGrid cols={{ base: 1, md: 2 }} spacing="lg" maw={900}>
        <Card>
          <Group justify="space-between" align="flex-start">
            <Stack gap={4}>
              <Text size="xs" c="dimmed" tt="uppercase" fw={600}>
                Identifier
              </Text>
              <Title order={2} ff="monospace" data-testid="shuttle-identifier">
                {identifier}
              </Title>
            </Stack>
            <ThemeIcon size={48} radius="md" variant="light">
              <IconForklift size={28} />
            </ThemeIcon>
          </Group>
          <Stack gap={4} mt="lg">
            <Text size="xs" c="dimmed" tt="uppercase" fw={600}>
              Status
            </Text>
            <Group gap="xs">
              <Badge size="lg" color={meta.color} variant="light" data-testid="shuttle-status">
                {meta.label}
              </Badge>
              <Text size="sm" c="dimmed">
                {meta.hint}
              </Text>
            </Group>
          </Stack>
          <Text size="xs" c="dimmed" mt="lg" title={formatDateTime(updated_at)}>
            Record last updated {formatRelative(updated_at)}
          </Text>
        </Card>

        <Card>
          <Group gap="lg" wrap="nowrap">
            <RingProgress
              size={150}
              thickness={14}
              roundCaps
              sections={[{ value: battery_percent, color: batteryColor(battery_percent) }]}
              label={
                <Text ta="center" fw={700} fz={26} data-testid="shuttle-battery">
                  {battery_percent}%
                </Text>
              }
              aria-label={`Battery ${battery_percent} percent`}
            />
            <Stack gap={4}>
              <Group gap={6}>
                <IconBattery2 size={18} />
                <Text fw={600}>Battery</Text>
              </Group>
              <Text size="sm" c="dimmed">
                {battery_percent >= 50
                  ? 'Healthy charge level.'
                  : battery_percent >= 20
                    ? 'Charge soon.'
                    : 'Low battery — schedule charging.'}
              </Text>
            </Stack>
          </Group>
        </Card>
      </SimpleGrid>
      <Group gap={6} mt="lg" c="dimmed">
        <IconInfoCircle size={16} />
        <Text size="xs">Values are read from the database. Live telemetry and status editing are out of scope.</Text>
      </Group>
    </>
  );
}
