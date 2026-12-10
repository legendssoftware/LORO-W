'use client';

import { useQuery, type QueryClient } from '@tanstack/react-query';
import { useApiClient } from '@/api/hooks/use-api-client';
import { getFuelBalance, getFuelBalances } from '@/api/endpoints/fuel-allowance';

export const FUEL_BALANCES_QUERY_KEY = ['user', 'fuel-balances'] as const;
const FUEL_BALANCE_QUERY_KEY_PREFIX = ['user', 'fuel-balance'] as const;

export function fuelBalanceQueryKey(ref: string | number) {
  return [...FUEL_BALANCE_QUERY_KEY_PREFIX, String(ref)] as const;
}

/** Refetch the staff list and every single-user balance together so they never disagree. */
export function invalidateFuelBalances(queryClient: QueryClient): Promise<void> {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: FUEL_BALANCES_QUERY_KEY }),
    queryClient.invalidateQueries({ queryKey: FUEL_BALANCE_QUERY_KEY_PREFIX }),
  ]).then(() => undefined);
}

/** Org fuel balances for the staff list. */
export function useFuelBalances(options?: { enabled?: boolean }) {
  const client = useApiClient();
  return useQuery({
    queryKey: FUEL_BALANCES_QUERY_KEY,
    queryFn: () => getFuelBalances(client),
    enabled: options?.enabled !== false,
    staleTime: 60_000,
  });
}

/** One user’s allowance, spend, and day rows for settings. */
export function useFuelBalance(ref: string | number | null | undefined, options?: { enabled?: boolean }) {
  const client = useApiClient();
  const ready = ref != null && String(ref).length > 0;
  return useQuery({
    queryKey: fuelBalanceQueryKey(ref ?? ''),
    queryFn: () => getFuelBalance(client, ref as string | number),
    enabled: options?.enabled !== false && ready,
    staleTime: 60_000,
  });
}
