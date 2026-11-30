import { Button, Center, Loader, Stack, Text, ThemeIcon, Title } from '@mantine/core';
import type { ReactNode } from 'react';

import { IconAlertTriangle, IconRefresh } from './icons';
import { isApiError } from '../api/client';

export function FullPageLoader({ label = 'Loading Gridora…' }: { label?: string }) {
  return (
    <Center h="100dvh">
      <Stack align="center" gap="sm">
        <Loader type="bars" />
        <Text c="dimmed" size="sm">
          {label}
        </Text>
      </Stack>
    </Center>
  );
}

export function SectionLoader({ label }: { label: string }) {
  return (
    <Center py="xl" mih={200}>
      <Stack align="center" gap="xs" role="status">
        <Loader size="sm" />
        <Text c="dimmed" size="sm">
          {label}
        </Text>
      </Stack>
    </Center>
  );
}

interface ErrorStateProps {
  title?: string;
  message?: string;
  error?: unknown;
  onRetry?: () => void;
  fullPage?: boolean;
}

export function ErrorState({ title = 'Something went wrong', message, error, onRetry, fullPage }: ErrorStateProps) {
  const detail = message ?? (isApiError(error) ? error.message : 'An unexpected error occurred.');
  return (
    <Center h={fullPage ? '100dvh' : undefined} py="xl" mih={200}>
      <Stack align="center" gap="xs" maw={420} ta="center" role="alert">
        <ThemeIcon color="red" variant="light" size={44} radius="xl">
          <IconAlertTriangle size={24} />
        </ThemeIcon>
        <Title order={4}>{title}</Title>
        <Text c="dimmed" size="sm">
          {detail}
        </Text>
        {onRetry && (
          <Button variant="light" leftSection={<IconRefresh size={16} />} onClick={onRetry} mt="xs">
            Try again
          </Button>
        )}
      </Stack>
    </Center>
  );
}

export function EmptyState({ icon, title, children }: { icon: ReactNode; title: string; children?: ReactNode }) {
  return (
    <Center py="xl" mih={180}>
      <Stack align="center" gap={6} maw={360} ta="center">
        <ThemeIcon variant="light" color="gray" size={44} radius="xl">
          {icon}
        </ThemeIcon>
        <Text fw={600}>{title}</Text>
        {children && (
          <Text c="dimmed" size="sm">
            {children}
          </Text>
        )}
      </Stack>
    </Center>
  );
}
