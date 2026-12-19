'use client';

import { useEffect, useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useApiClient } from '@/api/hooks/use-api-client';
import { useTokenReady } from '@/api/hooks/use-token-ready';
import {
  getNavIntelCounts,
  markNavIntelRead,
  type MarkNavIntelReadBody,
  type NavIntelSection,
} from '@/api/endpoints/nav-intel';

export const NAV_INTEL_COUNTS_QUERY_KEY = ['nav-intel', 'counts'] as const;

const POLL_MS = 45_000;

export function useNavIntelCounts(options?: { enabled?: boolean }) {
  const client = useApiClient();
  const { isTokenReady } = useTokenReady();
  const enabled = options?.enabled !== false && isTokenReady;

  return useQuery({
    queryKey: NAV_INTEL_COUNTS_QUERY_KEY,
    queryFn: ({ signal }) => getNavIntelCounts(client, { signal }),
    enabled,
    staleTime: 20_000,
    refetchInterval: enabled ? POLL_MS : false,
    refetchOnWindowFocus: true,
  });
}

export function useMarkNavIntelRead() {
  const client = useApiClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: MarkNavIntelReadBody) => markNavIntelRead(client, body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: NAV_INTEL_COUNTS_QUERY_KEY });
    },
  });
}

/**
 * Marks a section item as read once when `entityKey` becomes available.
 * Safe to call from detail/modal mounts.
 */
export function useMarkNavIntelReadOnOpen(
  section: NavIntelSection,
  entityKey: string | number | null | undefined,
  options?: { enabled?: boolean }
) {
  const { mutate } = useMarkNavIntelRead();
  const markedRef = useRef<string | null>(null);
  const enabled = options?.enabled !== false;
  const key =
    entityKey != null && String(entityKey).trim() !== ''
      ? String(entityKey)
      : null;

  useEffect(() => {
    if (!enabled || !key) return;
    const token = `${section}:${key}`;
    if (markedRef.current === token) return;
    markedRef.current = token;
    mutate({ section, entityKey: key });
  }, [enabled, key, section, mutate]);
}

/** Sidebar path → nav-intel section. */
export function navIntelSectionForPath(path: string): NavIntelSection | null {
  switch (path) {
    case '/claims':
      return 'claims';
    case '/approvals':
      return 'approvals';
    case '/staff':
      return 'staff';
    case '/planning':
      return 'planning';
    case '/deliveries':
      return 'deliveries';
    default:
      return null;
  }
}
