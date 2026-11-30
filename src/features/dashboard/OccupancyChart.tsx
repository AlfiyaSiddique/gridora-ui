import { BarChart } from '@mantine/charts';
import { Table, Text, VisuallyHidden } from '@mantine/core';

import type { HistoryDay } from '../../api/types';

const weekday = new Intl.DateTimeFormat(undefined, { weekday: 'short', day: 'numeric', timeZone: 'UTC' });

/** Dates arrive as warehouse-local calendar days (YYYY-MM-DD); format them without shifting time zones. */
export const dayLabel = (day: HistoryDay) => (day.is_today ? 'Today' : weekday.format(new Date(`${day.date}T00:00:00Z`)));

export function OccupancyChart({ history }: { history: HistoryDay[] }) {
  const data = history.map((day) => ({ ...day, label: dayLabel(day) }));
  return (
    <>
      <BarChart
        h={260}
        data={data}
        dataKey="label"
        type="stacked"
        series={[
          { name: 'occupied', label: 'Occupied', color: 'red.6' },
          { name: 'free', label: 'Free', color: 'green.5' },
        ]}
        yAxisProps={{ domain: [0, 24], ticks: [0, 6, 12, 18, 24] }}
        withLegend
        legendProps={{ verticalAlign: 'bottom' }}
        tickLine="none"
        gridAxis="y"
        barProps={{ radius: 2 }}
        aria-hidden="true"
      />
      {/* The same numbers as an accessible table (and a precise reading for auditors). */}
      <Table.ScrollContainer minWidth={520} mt="md">
        <Table fz="xs" ta="center" withRowBorders={false} data-testid="history-table">
          <caption>
            <VisuallyHidden>Storage occupancy over the last seven days</VisuallyHidden>
          </caption>
          <Table.Thead>
            <Table.Tr>
              <Table.Th ta="left">Day</Table.Th>
              {data.map((day) => (
                <Table.Th key={day.date} ta="center" title={day.date}>
                  {day.label}
                </Table.Th>
              ))}
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {(['occupied', 'free', 'loads', 'unloads'] as const).map((key) => (
              <Table.Tr key={key}>
                <Table.Td ta="left">
                  <Text size="xs" c="dimmed" tt="capitalize">
                    {key}
                  </Text>
                </Table.Td>
                {data.map((day) => (
                  <Table.Td key={day.date} fw={key === 'occupied' ? 600 : 400} data-testid={`history-${key}-${day.date}`}>
                    {day[key]}
                  </Table.Td>
                ))}
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </Table.ScrollContainer>
    </>
  );
}
