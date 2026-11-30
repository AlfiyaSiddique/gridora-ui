import { ActionIcon, Badge, Button, Card, Menu, Select, Table, Text, Tooltip } from '@mantine/core';
import { modals } from '@mantine/modals';
import { notifications } from '@mantine/notifications';
import { useState } from 'react';

import { IconDots, IconKey, IconLock, IconUserCheck, IconUserOff, IconUserPlus } from '../../components/icons';
import { isApiError } from '../../api/client';
import { useUpdateUser, useUsers } from '../../api/hooks';
import type { UpdateUserInput, User } from '../../api/types';
import { PageHeader } from '../../components/PageHeader';
import { RoleBadge } from '../../components/RoleBadge';
import { ErrorState, SectionLoader } from '../../components/StateViews';
import { formatRelative } from '../../lib/format';
import { CreateUserModal, ResetPasswordModal } from './UserFormModals';

export function UsersPage() {
  const users = useUsers();
  const updateUser = useUpdateUser();
  const [creating, setCreating] = useState(false);
  const [resetting, setResetting] = useState<User | null>(null);

  const update = async (user: User, input: UpdateUserInput, success: string) => {
    try {
      await updateUser.mutateAsync({ id: user.id, input });
      notifications.show({ color: 'green', title: 'User updated', message: success });
    } catch (error) {
      notifications.show({ color: 'red', title: 'Update failed', message: isApiError(error) ? error.message : 'Please try again.' });
    }
  };

  const confirmDeactivate = (user: User) =>
    modals.openConfirmModal({
      title: <Text fw={600}>Remove access for {user.username}?</Text>,
      children: (
        <Text size="sm">
          They are signed out immediately and can no longer sign in. Their past pallet movements stay in the audit history.
          You can restore access later.
        </Text>
      ),
      labels: { confirm: 'Remove access', cancel: 'Cancel' },
      confirmProps: { color: 'red' },
      onConfirm: () => update(user, { is_active: false }, `${user.username} no longer has access.`),
    });

  if (users.isPending) return <SectionLoader label="Loading users…" />;
  if (users.isError) return <ErrorState title="Couldn’t load users" error={users.error} onRetry={() => users.refetch()} />;

  return (
    <>
      <PageHeader
        title="Users"
        description="Create accounts, assign roles, reset passwords and remove access"
        actions={
          <Button leftSection={<IconUserPlus size={18} />} onClick={() => setCreating(true)}>
            Add user
          </Button>
        }
      />
      <Card padding={0}>
        <Table.ScrollContainer minWidth={720}>
          <Table verticalSpacing="sm" horizontalSpacing="md" highlightOnHover data-testid="users-table">
            <Table.Thead>
              <Table.Tr>
                <Table.Th>User</Table.Th>
                <Table.Th>Role</Table.Th>
                <Table.Th>Access</Table.Th>
                <Table.Th>Last sign-in</Table.Th>
                <Table.Th w={60} aria-label="Actions" />
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {users.data.map((user) => {
                const fullName = [user.first_name, user.last_name].filter(Boolean).join(' ');
                const isAdmin = user.role === 'ADMIN';
                return (
                  <Table.Tr key={user.id} data-testid={`user-row-${user.username}`} opacity={user.is_active ? 1 : 0.6}>
                    <Table.Td>
                      <Text size="sm" fw={600}>
                        {user.username}
                      </Text>
                      {fullName && (
                        <Text size="xs" c="dimmed">
                          {fullName}
                        </Text>
                      )}
                    </Table.Td>
                    <Table.Td>
                      {isAdmin ? (
                        <RoleBadge role="ADMIN" />
                      ) : (
                        <Select
                          size="xs"
                          w={150}
                          aria-label={`Role for ${user.username}`}
                          data={[
                            { value: 'TECHNICIAN', label: 'Technician' },
                            { value: 'AUDITOR', label: 'Auditor' },
                          ]}
                          value={user.role}
                          allowDeselect={false}
                          disabled={!user.is_active}
                          onChange={(role) =>
                            role &&
                            role !== user.role &&
                            update(user, { role: role as 'TECHNICIAN' | 'AUDITOR' }, `${user.username} is now ${role.toLowerCase()}.`)
                          }
                        />
                      )}
                    </Table.Td>
                    <Table.Td>
                      <Badge color={user.is_active ? 'green' : 'gray'} variant="dot" data-testid="user-access">
                        {user.is_active ? 'Active' : 'Access removed'}
                      </Badge>
                    </Table.Td>
                    <Table.Td>
                      <Text size="sm" c="dimmed">
                        {user.last_login ? formatRelative(user.last_login) : 'Never'}
                      </Text>
                    </Table.Td>
                    <Table.Td>
                      {isAdmin ? (
                        <Tooltip label="Administrator accounts are managed by the deployment setup">
                          <IconLock size={16} color="var(--mantine-color-dimmed)" aria-label="Managed by setup" />
                        </Tooltip>
                      ) : (
                        <Menu position="bottom-end" withinPortal>
                          <Menu.Target>
                            <ActionIcon variant="subtle" color="gray" aria-label={`Actions for ${user.username}`}>
                              <IconDots size={18} />
                            </ActionIcon>
                          </Menu.Target>
                          <Menu.Dropdown>
                            <Menu.Item leftSection={<IconKey size={16} />} onClick={() => setResetting(user)} disabled={!user.is_active}>
                              Reset password
                            </Menu.Item>
                            {user.is_active ? (
                              <Menu.Item color="red" leftSection={<IconUserOff size={16} />} onClick={() => confirmDeactivate(user)}>
                                Remove access
                              </Menu.Item>
                            ) : (
                              <Menu.Item
                                leftSection={<IconUserCheck size={16} />}
                                onClick={() => update(user, { is_active: true }, `${user.username} can sign in again.`)}
                              >
                                Restore access
                              </Menu.Item>
                            )}
                          </Menu.Dropdown>
                        </Menu>
                      )}
                    </Table.Td>
                  </Table.Tr>
                );
              })}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      </Card>

      <CreateUserModal opened={creating} onClose={() => setCreating(false)} />
      <ResetPasswordModal user={resetting} onClose={() => setResetting(null)} />
    </>
  );
}
