import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';

import { ErrorState, FullPageLoader } from '../components/StateViews';
import { ForbiddenPage } from '../pages/ForbiddenPage';
import { useAuth } from './AuthProvider';
import { can, type Capability } from './roles';

/** Renders children only for a signed-in user; otherwise redirects to /login and remembers the target. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { status, retry } = useAuth();
  const location = useLocation();

  if (status === 'loading') return <FullPageLoader />;
  if (status === 'error')
    return (
      <ErrorState
        title="Could not load your profile"
        message="The server did not respond. It may be waking up from sleep — this can take up to a minute."
        onRetry={retry}
        fullPage
      />
    );
  if (status === 'anonymous') return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return children;
}

/** Route-level role check (UI only; the API enforces the same rule). */
export function RequireCapability({ capability, children }: { capability: Capability; children: ReactNode }) {
  const { user } = useAuth();
  if (!user || !can[capability](user.role)) return <ForbiddenPage />;
  return children;
}
