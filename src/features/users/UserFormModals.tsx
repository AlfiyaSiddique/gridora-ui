import { Alert, Button, Group, Modal, PasswordInput, SegmentedControl, SimpleGrid, Stack, Text, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import { notifications } from '@mantine/notifications';
import { useEffect, useState } from 'react';

import { IconAlertCircle } from '../../components/icons';
import { isApiError } from '../../api/client';
import { useCreateUser, useSetPassword } from '../../api/hooks';
import type { CreateUserInput, User } from '../../api/types';

// Client-side hints only; the API runs Django's full password validators.
const passwordRule = (value: string) =>
  value.length < 12 ? 'Use at least 12 characters' : /\s/.test(value) ? 'Spaces are not allowed' : null;
const confirmRule = (value: string, values: { password: string }) =>
  value === values.password ? null : 'Passwords do not match';

/** Applies an ApiError to a form: field messages on fields, the summary in an alert. */
function useServerErrors() {
  const [message, setMessage] = useState<string | null>(null);
  const apply = (error: unknown, setErrors: (errors: Record<string, string>) => void) => {
    if (!isApiError(error)) return setMessage('Something went wrong. Please try again.');
    setMessage(error.message);
    setErrors(Object.fromEntries(Object.entries(error.fieldErrors).map(([field, messages]) => [field, messages.join(' ')])));
  };
  const alert = message && (
    <Alert color="red" variant="light" icon={<IconAlertCircle size={18} />} role="alert">
      {message}
    </Alert>
  );
  return { apply, alert, clear: () => setMessage(null) };
}

export function CreateUserModal({ opened, onClose }: { opened: boolean; onClose: () => void }) {
  const createUser = useCreateUser();
  const server = useServerErrors();
  const form = useForm({
    initialValues: { username: '', first_name: '', last_name: '', role: 'TECHNICIAN' as CreateUserInput['role'], password: '', confirm: '' },
    validate: {
      username: (v) => (/^[\w.@+-]{3,150}$/.test(v.trim()) ? null : 'Use 3+ letters, digits or . @ + - _'),
      password: passwordRule,
      confirm: confirmRule,
    },
  });

  useEffect(() => {
    if (opened) {
      form.reset();
      server.clear();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [opened]);

  const submit = form.onSubmit(async ({ confirm: _confirm, ...values }) => {
    server.clear();
    try {
      const user = await createUser.mutateAsync({ ...values, username: values.username.trim() });
      notifications.show({ color: 'green', title: 'User created', message: `${user.username} can now sign in.` });
      onClose();
    } catch (error) {
      server.apply(error, form.setErrors);
    }
  });

  return (
    <Modal opened={opened} onClose={onClose} title={<Text fw={600}>Add user</Text>} size="lg">
      <form onSubmit={submit} noValidate aria-label="Add user">
        <Stack gap="md">
          {server.alert}
          <TextInput label="Username" withAsterisk autoComplete="off" {...form.getInputProps('username')} />
          <SimpleGrid cols={{ base: 1, sm: 2 }}>
            <TextInput label="First name" {...form.getInputProps('first_name')} />
            <TextInput label="Last name" {...form.getInputProps('last_name')} />
          </SimpleGrid>
          <Stack gap={4}>
            <Text size="sm" fw={500}>
              Role
            </Text>
            <SegmentedControl
              aria-label="Role"
              data={[
                { value: 'TECHNICIAN', label: 'Technician · loads & unloads' },
                { value: 'AUDITOR', label: 'Auditor · read-only' },
              ]}
              {...form.getInputProps('role')}
            />
          </Stack>
          <SimpleGrid cols={{ base: 1, sm: 2 }}>
            <PasswordInput label="Password" withAsterisk autoComplete="new-password" description="At least 12 characters" {...form.getInputProps('password')} />
            <PasswordInput label="Confirm password" withAsterisk autoComplete="new-password" {...form.getInputProps('confirm')} />
          </SimpleGrid>
          <Group justify="flex-end">
            <Button variant="default" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" loading={createUser.isPending}>
              Create user
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}

export function ResetPasswordModal({ user, onClose }: { user: User | null; onClose: () => void }) {
  const setPassword = useSetPassword();
  const server = useServerErrors();
  const form = useForm({
    initialValues: { password: '', confirm: '' },
    validate: { password: passwordRule, confirm: confirmRule },
  });

  useEffect(() => {
    if (user) {
      form.reset();
      server.clear();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const submit = form.onSubmit(async ({ password }) => {
    if (!user) return;
    server.clear();
    try {
      await setPassword.mutateAsync({ id: user.id, password });
      notifications.show({
        color: 'green',
        title: 'Password reset',
        message: `${user.username} was signed out everywhere and must use the new password.`,
      });
      onClose();
    } catch (error) {
      server.apply(error, form.setErrors);
    }
  });

  return (
    <Modal opened={user !== null} onClose={onClose} title={<Text fw={600}>Reset password · {user?.username}</Text>}>
      <form onSubmit={submit} noValidate aria-label="Reset password">
        <Stack gap="md">
          {server.alert}
          <Text size="sm" c="dimmed">
            Setting a new password signs this user out of every open session.
          </Text>
          <PasswordInput label="New password" withAsterisk autoComplete="new-password" {...form.getInputProps('password')} />
          <PasswordInput label="Confirm new password" withAsterisk autoComplete="new-password" {...form.getInputProps('confirm')} />
          <Group justify="flex-end">
            <Button variant="default" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" loading={setPassword.isPending}>
              Set password
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}
