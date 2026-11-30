import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { SECONDARY_POLL_MS, WAREHOUSE_POLL_MS } from '../config';
import { api } from './client';
import type { CreateUserInput, LoadPalletInput, UpdateUserInput } from './types';

/**
 * Server state lives in TanStack Query, not in component state.
 *
 * Polling (refetchInterval) is how changes from other sessions reach this
 * one. It pauses while the tab is hidden and resumes, with an immediate
 * refetch, when the tab regains focus.
 */
export const queryKeys = {
  me: ['me'] as const,
  warehouse: ['warehouse'] as const,
  dashboard: ['dashboard'] as const,
  movements: ['movements'] as const,
  shuttle: ['shuttle'] as const,
  users: ['users'] as const,
};

export const useWarehouse = () =>
  useQuery({ queryKey: queryKeys.warehouse, queryFn: api.warehouse, refetchInterval: WAREHOUSE_POLL_MS });

export const useDashboard = () =>
  useQuery({ queryKey: queryKeys.dashboard, queryFn: api.dashboard, refetchInterval: SECONDARY_POLL_MS });

export const useMovements = () =>
  useQuery({ queryKey: queryKeys.movements, queryFn: () => api.movements(25), refetchInterval: SECONDARY_POLL_MS });

export const useShuttle = () =>
  useQuery({ queryKey: queryKeys.shuttle, queryFn: api.shuttle, refetchInterval: SECONDARY_POLL_MS });

export const useUsers = () => useQuery({ queryKey: queryKeys.users, queryFn: api.users });

/** After any stock operation (successful or rejected) every stock view re-reads the server. */
function useStockInvalidation() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all(
      [queryKeys.warehouse, queryKeys.dashboard, queryKeys.movements].map((queryKey) =>
        queryClient.invalidateQueries({ queryKey }),
      ),
    );
}

export function useLoadPallet() {
  const invalidate = useStockInvalidation();
  return useMutation({ mutationFn: (input: LoadPalletInput) => api.loadPallet(input), onSettled: invalidate });
}

export function useUnloadPallet() {
  const invalidate = useStockInvalidation();
  return useMutation({ mutationFn: (palletId: number) => api.unloadPallet(palletId), onSettled: invalidate });
}

function useUsersMutation<TVariables, TResult>(mutationFn: (variables: TVariables) => Promise<TResult>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSettled: () => queryClient.invalidateQueries({ queryKey: queryKeys.users }),
  });
}

export const useCreateUser = () => useUsersMutation((input: CreateUserInput) => api.createUser(input));

export const useUpdateUser = () =>
  useUsersMutation(({ id, input }: { id: number; input: UpdateUserInput }) => api.updateUser(id, input));

export const useSetPassword = () =>
  useUsersMutation(({ id, password }: { id: number; password: string }) => api.setPassword(id, password));
