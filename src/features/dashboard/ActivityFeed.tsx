import { Text, ThemeIcon, Timeline } from '@mantine/core';

import { IconArrowDownToArc, IconArrowUpFromArc, IconHistory } from '../../components/icons';
import { useMovements } from '../../api/hooks';
import { EmptyState, ErrorState, SectionLoader } from '../../components/StateViews';
import { formatDateTime, formatRelative } from '../../lib/format';

/** The movement ledger: who loaded or unloaded which pallet, where and when. */
export function ActivityFeed() {
  const movements = useMovements();

  if (movements.isPending) return <SectionLoader label="Loading activity…" />;
  if (movements.isError) return <ErrorState error={movements.error} onRetry={() => movements.refetch()} />;
  if (movements.data.length === 0)
    return (
      <EmptyState icon={<IconHistory size={22} />} title="No movements yet">
        Loads and unloads will appear here.
      </EmptyState>
    );

  return (
    <Timeline bulletSize={26} lineWidth={2} data-testid="activity-feed">
      {movements.data.map((movement) => {
        const isLoad = movement.kind === 'LOAD';
        return (
          <Timeline.Item
            key={`${movement.kind}-${movement.pallet_id}`}
            bullet={
              <ThemeIcon size={26} radius="xl" color={isLoad ? 'red' : 'green'} variant="light">
                {isLoad ? <IconArrowDownToArc size={14} /> : <IconArrowUpFromArc size={14} />}
              </ThemeIcon>
            }
            title={
              <Text size="sm" fw={500}>
                <Text span ff="monospace" fw={600}>
                  {movement.pallet_number}
                </Text>{' '}
                {isLoad ? 'loaded into' : 'unloaded from'}{' '}
                <Text span ff="monospace" fw={600}>
                  {movement.location}
                </Text>
              </Text>
            }
          >
            <Text size="xs" c="dimmed">
              {movement.product_name} · qty {movement.quantity}
            </Text>
            <Text size="xs" c="dimmed" title={formatDateTime(movement.at)}>
              {movement.actor} · {formatRelative(movement.at)}
            </Text>
          </Timeline.Item>
        );
      })}
    </Timeline>
  );
}
