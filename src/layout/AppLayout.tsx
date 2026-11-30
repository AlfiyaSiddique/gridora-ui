import { ActionIcon, AppShell, Avatar, Burger, Group, NavLink, Stack, Text, Tooltip } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { Link, NavLink as RouterNavLink, Outlet, useLocation } from 'react-router';

import {
  IconBuildingWarehouse,
  IconChartHistogram,
  IconForklift,
  IconLogout,
  IconUsersGroup,
  type Icon,
} from '../components/icons';
import { useAuth } from '../auth/AuthProvider';
import { can, type Capability } from '../auth/roles';
import { Logo } from '../components/Logo';
import { RoleBadge } from '../components/RoleBadge';
import classes from './AppLayout.module.css';
import { LiveIndicator } from './LiveIndicator';

interface NavItem {
  to: string;
  label: string;
  icon: Icon;
  capability?: Capability;
}

const NAV_ITEMS: NavItem[] = [
  { to: '/floor', label: 'Floor map', icon: IconBuildingWarehouse },
  { to: '/dashboard', label: 'Audit dashboard', icon: IconChartHistogram, capability: 'audit' },
  { to: '/shuttle', label: 'Shuttle', icon: IconForklift },
  { to: '/users', label: 'Users', icon: IconUsersGroup, capability: 'manageUsers' },
];

export function AppLayout() {
  const { user, logout } = useAuth();
  const [opened, { toggle, close }] = useDisclosure();
  const { pathname } = useLocation();
  if (!user) return null;

  const items = NAV_ITEMS.filter((item) => !item.capability || can[item.capability](user.role));
  const displayName = [user.first_name, user.last_name].filter(Boolean).join(' ') || user.username;

  return (
    <AppShell
      header={{ height: 60 }}
      navbar={{ width: 248, breakpoint: 'sm', collapsed: { mobile: !opened } }}
      padding={{ base: 'sm', sm: 'lg' }}
    >
      <AppShell.Header className={classes.header}>
        <Group h="100%" px="md" justify="space-between" wrap="nowrap">
          <Group gap="sm" wrap="nowrap">
            <Burger opened={opened} onClick={toggle} hiddenFrom="sm" size="sm" aria-label="Toggle navigation" />
            <Link to="/" aria-label="Gridora home" style={{ textDecoration: 'none' }}>
              <Logo />
            </Link>
          </Group>
          <Group gap="md" wrap="nowrap">
            <LiveIndicator />
            <Group gap={8} wrap="nowrap" visibleFrom="sm">
              <Text size="sm" fw={500} data-testid="current-user">
                {user.username}
              </Text>
              <RoleBadge role={user.role} data-testid="current-role" />
            </Group>
          </Group>
        </Group>
      </AppShell.Header>

      <AppShell.Navbar className={classes.navbar} p="sm" aria-label="Main navigation">
        <AppShell.Section grow>
          <Stack gap={4} mt="xs">
            {items.map((item) => (
              <NavLink
                key={item.to}
                component={RouterNavLink}
                to={item.to}
                label={item.label}
                leftSection={<item.icon size={20} stroke={1.6} />}
                active={pathname.startsWith(item.to)}
                onClick={close}
                className={classes.navLink}
              />
            ))}
          </Stack>
        </AppShell.Section>
        <AppShell.Section className={classes.userSection}>
          <Group gap="sm" wrap="nowrap">
            <Avatar color="brand" radius="xl" size={36}>
              {displayName.slice(0, 2).toUpperCase()}
            </Avatar>
            <div style={{ flex: 1, minWidth: 0 }}>
              <Text size="sm" fw={600} c="white" truncate>
                {displayName}
              </Text>
              <RoleBadge role={user.role} size="xs" variant="filled" />
            </div>
            <Tooltip label="Sign out">
              <ActionIcon variant="subtle" color="gray.3" size="lg" onClick={() => logout()} aria-label="Sign out">
                <IconLogout size={20} />
              </ActionIcon>
            </Tooltip>
          </Group>
        </AppShell.Section>
      </AppShell.Navbar>

      <AppShell.Main className={classes.main}>
        <div className={classes.content}>
          <Outlet />
        </div>
      </AppShell.Main>
    </AppShell>
  );
}
