import { Button, Center, Stack, Text, ThemeIcon, Title } from '@mantine/core';
import { IconLock } from '../components/icons';
import { Link } from 'react-router';

export function ForbiddenPage() {
  return (
    <Center py={80}>
      <Stack align="center" gap="xs" maw={420} ta="center">
        <ThemeIcon size={52} radius="xl" variant="light" color="gray">
          <IconLock size={28} />
        </ThemeIcon>
        <Title order={3}>You don’t have access to this page</Title>
        <Text c="dimmed" size="sm">
          Your role doesn’t include this area of Gridora. Ask an administrator if you think this is a mistake.
        </Text>
        <Button component={Link} to="/floor" variant="light" mt="sm">
          Back to the floor map
        </Button>
      </Stack>
    </Center>
  );
}
