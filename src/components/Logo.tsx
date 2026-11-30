import { Group, Text } from '@mantine/core';

/** 3x3 mark echoing the floor grid: amber transfer cell, red occupied, green free. */
export function LogoMark({ size = 28 }: { size?: number }) {
  const cells = ['#f5b014', '#4f6bed', '#4f6bed', '#4f6bed', '#e5484d', '#4f6bed', '#4f6bed', '#4f6bed', '#30a46c'];
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="7" fill="#1d2939" />
      {cells.map((fill, i) => (
        <rect key={i} x={6 + (i % 3) * 7.25} y={6 + Math.floor(i / 3) * 7.25} width="5.5" height="5.5" rx="1.2" fill={fill} />
      ))}
    </svg>
  );
}

export function Logo({ inverted = false }: { inverted?: boolean }) {
  return (
    <Group gap={10} wrap="nowrap">
      <LogoMark />
      <Text fw={700} fz={19} lts={-0.3} c={inverted ? 'white' : 'ink.9'}>
        Gridora
      </Text>
    </Group>
  );
}
