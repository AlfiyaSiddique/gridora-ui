import { Button, Center, Stack, Text, Title } from '@mantine/core';
import { Link } from 'react-router';

export function NotFoundPage() {
  return (
    <Center py={80}>
      <Stack align="center" gap="xs" ta="center">
        <Text ff="monospace" fz={48} fw={600} c="brand.6">
          404
        </Text>
        <Title order={3}>This location isn’t on the floor plan</Title>
        <Text c="dimmed" size="sm">
          The page you’re looking for doesn’t exist.
        </Text>
        <Button component={Link} to="/floor" variant="light" mt="sm">
          Back to the floor map
        </Button>
      </Stack>
    </Center>
  );
}
