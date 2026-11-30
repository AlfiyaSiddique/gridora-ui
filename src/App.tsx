import { MantineProvider } from '@mantine/core';
import { ModalsProvider } from '@mantine/modals';
import { Notifications } from '@mantine/notifications';
import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router';

import { isApiError } from './api/client';
import { queryKeys } from './api/hooks';
import { AuthProvider } from './auth/AuthProvider';
import { RequireAuth, RequireCapability } from './auth/guards';
import { SectionLoader } from './components/StateViews';
import { FloorPage } from './features/floor/FloorPage';
import { ShuttlePage } from './features/shuttle/ShuttlePage';
import { UsersPage } from './features/users/UsersPage';
import { AppLayout } from './layout/AppLayout';
import { HomePage } from './pages/home/HomePage';
import { LoginPage } from './pages/LoginPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { theme } from './theme';

// The dashboard pulls in the charting library; load it only when an auditor/admin opens it.
const DashboardPage = lazy(() =>
  import('./features/dashboard/DashboardPage').then((module) => ({ default: module.DashboardPage })),
);

// A 403 usually means an admin changed this user's role while they were
// signed in: re-read the profile so navigation and actions update.
const onError = (error: unknown) => {
  if (isApiError(error) && error.status === 403) queryClient.invalidateQueries({ queryKey: queryKeys.me });
};

const queryClient = new QueryClient({
  queryCache: new QueryCache({ onError }),
  mutationCache: new MutationCache({ onError }),
  defaultOptions: {
    queries: {
      // Client errors (401/403/404) will not fix themselves; retry only network/server failures.
      retry: (failureCount, error) => !(isApiError(error) && error.status >= 400 && error.status < 500) && failureCount < 2,
      refetchOnWindowFocus: true,
    },
  },
});

export function App() {
  return (
    <MantineProvider theme={theme} defaultColorScheme="light">
      <QueryClientProvider client={queryClient}>
        <ModalsProvider>
          <Notifications position="top-right" limit={4} />
          <BrowserRouter>
            <AuthProvider>
              <Routes>
                {/* Public pages */}
                <Route path="/" element={<HomePage />} />
                <Route path="/login" element={<LoginPage />} />
                {/* Signed-in application */}
                <Route
                  element={
                    <RequireAuth>
                      <AppLayout />
                    </RequireAuth>
                  }
                >
                  <Route path="floor" element={<FloorPage />} />
                  <Route path="shuttle" element={<ShuttlePage />} />
                  <Route
                    path="dashboard"
                    element={
                      <RequireCapability capability="audit">
                        <Suspense fallback={<SectionLoader label="Loading dashboard…" />}>
                          <DashboardPage />
                        </Suspense>
                      </RequireCapability>
                    }
                  />
                  <Route
                    path="users"
                    element={
                      <RequireCapability capability="manageUsers">
                        <UsersPage />
                      </RequireCapability>
                    }
                  />
                  <Route path="*" element={<NotFoundPage />} />
                </Route>
              </Routes>
            </AuthProvider>
          </BrowserRouter>
        </ModalsProvider>
      </QueryClientProvider>
    </MantineProvider>
  );
}
