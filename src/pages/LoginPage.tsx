import { Alert, Box, Button, Paper, PasswordInput, Stack, Text, TextInput, Title } from '@mantine/core';
import { useForm } from '@mantine/form';
import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';

import { IconAlertCircle, IconInfoCircle } from '../components/icons';
import { isApiError } from '../api/client';
import { useAuth } from '../auth/AuthProvider';
import { Logo, LogoMark } from '../components/Logo';
import classes from './LoginPage.module.css';

export function LoginPage() {
  const { status, login, notice } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const form = useForm({
    initialValues: { username: '', password: '' },
    validate: {
      username: (value) => (value.trim() ? null : 'Enter your username'),
      password: (value) => (value ? null : 'Enter your password'),
    },
  });

  const target = (location.state as { from?: string } | null)?.from ?? '/';
  if (status === 'authenticated') return <Navigate to={target} replace />;

  const handleSubmit = form.onSubmit(async ({ username, password }) => {
    setSubmitting(true);
    setError(null);
    try {
      await login(username.trim(), password);
      navigate(target, { replace: true });
    } catch (err) {
      setError(isApiError(err) ? err.message : 'Sign-in failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  });

  return (
    <div className={classes.page}>
      <aside className={classes.brandPanel} aria-hidden="true">
        <Logo inverted />
        <div>
          <div className={classes.miniGrid}>
            {Array.from({ length: 25 }, (_, i) => (
              <span key={i} className={classes.miniCell} data-kind={i === 0 ? 'transfer' : [3, 6, 7, 12, 16, 18, 19, 22].includes(i) ? 'occupied' : 'free'} />
            ))}
          </div>
          <Title order={2} c="white" mt={40} fz={30} lh={1.2}>
            Every pallet, every slot,
            <br />
            always in sync.
          </Title>
          <Text c="ink.3" mt="sm" maw={380}>
            Live floor map, shuttle-backed load and unload, and an audit trail for every movement.
          </Text>
        </div>
        <Text c="ink.4" size="xs">
          Gridora · warehouse floor control
        </Text>
      </aside>

      <main className={classes.formPanel}>
        <Paper className={classes.card} p={{ base: 'lg', sm: 36 }} radius="lg" withBorder>
          <Box hiddenFrom="md" mb="lg">
            <LogoMark size={36} />
          </Box>
          <Title order={2} fz={26}>
            Sign in
          </Title>
          <Text c="dimmed" size="sm" mt={4} mb="lg">
            Use the account your administrator gave you.
          </Text>

          <form onSubmit={handleSubmit} noValidate>
            <Stack gap="md">
              {notice && !error && (
                <Alert color="yellow" variant="light" icon={<IconInfoCircle size={18} />}>
                  {notice}
                </Alert>
              )}
              {error && (
                <Alert color="red" variant="light" icon={<IconAlertCircle size={18} />} role="alert" data-testid="login-error">
                  {error}
                </Alert>
              )}
              <TextInput label="Username" autoComplete="username" autoFocus {...form.getInputProps('username')} />
              <PasswordInput label="Password" autoComplete="current-password" {...form.getInputProps('password')} />
              <Button type="submit" size="md" loading={submitting} fullWidth mt="xs">
                Sign in
              </Button>
            </Stack>
          </form>
        </Paper>
      </main>
    </div>
  );
}
