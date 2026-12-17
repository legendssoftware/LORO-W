'use client';

import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@clerk/nextjs';
import { useOrgId, useActiveClerkOrganizationId } from '@/lib/org-id-context';
import { getClerkTokenParams } from '@/lib/clerk-session-token';
import { latestRepLocationsQueryKey, setRepLocationStreamConnected } from '@/api/hooks/use-latest-rep-locations';
import type { LatestRepLocationsData, RepPositionEvent } from '@/api/types/tracking';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4400';

/** The server sends a heartbeat every 25 s; two missed beats means the connection is dead. */
const SILENCE_TIMEOUT_MS = 60_000;
const RECONNECT_BASE_MS = 2_000;
const RECONNECT_MAX_MS = 60_000;

/** Exponential backoff with full jitter, so a restarted API is not hit by every tab at the same instant. */
export function reconnectDelayMs(attempt: number, random: () => number = Math.random): number {
  const ceiling = Math.min(RECONNECT_MAX_MS, RECONNECT_BASE_MS * 2 ** attempt);
  return Math.round(ceiling / 2 + random() * (ceiling / 2));
}

/** Applies one position event to a cached latest-locations payload. Returns null when the rep is not in it. */
export function patchLatestLocations(
  current: LatestRepLocationsData | null | undefined,
  event: RepPositionEvent,
): LatestRepLocationsData | null {
  if (!current) return null;
  const index = current.locations.findIndex((row) => row.user.clerkUserId === event.ownerClerkUserId);
  if (index < 0) return null;
  const existing = current.locations[index];
  // A late event must not move a rep backwards in time.
  if (new Date(event.recordedAt).getTime() < new Date(existing.recordedAt).getTime()) return current;

  const next = [...current.locations];
  next[index] = {
    ...existing,
    latitude: event.latitude,
    longitude: event.longitude,
    accuracy: event.accuracy ?? existing.accuracy,
    speed: event.speed ?? existing.speed,
    heading: event.heading ?? existing.heading,
    batteryLevel: event.batteryLevel ?? existing.batteryLevel,
    // The address belongs to the old spot; the next full refresh decodes the new one.
    address: null,
    recordedAt: event.recordedAt,
    liveness: 'live',
    ageSeconds: 0,
  };
  return { ...current, locations: next };
}

function parsePositionEvent(block: string): RepPositionEvent | null {
  let eventType = 'message';
  let data = '';
  for (const line of block.split('\n')) {
    if (line.startsWith('event:')) eventType = line.slice(6).trim();
    else if (line.startsWith('data:')) data += line.slice(5).trim();
  }
  if (eventType !== 'position' || !data) return null;
  try {
    const parsed = JSON.parse(data) as Partial<RepPositionEvent>;
    if (typeof parsed.ownerClerkUserId !== 'string' || typeof parsed.latitude !== 'number') return null;
    return parsed as RepPositionEvent;
  } catch {
    return null;
  }
}

/**
 * Subscribe to SSE location updates and patch the latest-rep-locations cache in place.
 * A rep that is not in the cache yet triggers one debounced refetch. A silent connection is dropped and
 * re-opened with jittered backoff; while it is down, the query's own polling covers for it.
 */
export function useRepLocationStream(options?: {
  enabled?: boolean;
  maxAgeHours?: number;
}) {
  const { getToken } = useAuth();
  const orgId = useOrgId();
  const activeClerkOrganizationId = useActiveClerkOrganizationId();
  const queryClient = useQueryClient();
  const enabled = options?.enabled !== false;
  const maxAgeHours = options?.maxAgeHours ?? 2;

  useEffect(() => {
    if (!enabled) return;

    let aborted = false;
    let attempt = 0;
    let invalidateTimer: ReturnType<typeof setTimeout> | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let silenceTimer: ReturnType<typeof setTimeout> | null = null;
    let controller: AbortController | null = null;
    const queryKey = latestRepLocationsQueryKey({ maxAgeHours });

    function scheduleInvalidate(): void {
      if (invalidateTimer) return;
      invalidateTimer = setTimeout(() => {
        invalidateTimer = null;
        void queryClient.invalidateQueries({ queryKey });
      }, 2000);
    }

    function armSilenceWatchdog(): void {
      if (silenceTimer) clearTimeout(silenceTimer);
      silenceTimer = setTimeout(() => controller?.abort(), SILENCE_TIMEOUT_MS);
    }

    function handlePosition(event: RepPositionEvent): void {
      const current = queryClient.getQueryData<LatestRepLocationsData | null>(queryKey);
      const patched = patchLatestLocations(current, event);
      if (patched === null) {
        scheduleInvalidate();
        return;
      }
      if (patched !== current) queryClient.setQueryData(queryKey, patched);
    }

    async function connect() {
      controller = new AbortController();
      try {
        const token = await getToken(getClerkTokenParams(orgId, activeClerkOrganizationId));
        if (!token || aborted) return;

        const response = await fetch(`${API_URL}/gps/locations/stream`, {
          headers: { Authorization: `Bearer ${token}`, Accept: 'text/event-stream' },
          signal: controller.signal,
        });
        if (!response.ok || !response.body || aborted) throw new Error(`stream ${response.status}`);

        attempt = 0;
        setRepLocationStreamConnected(true);
        // A reconnect may have missed events; reconcile once with the full state.
        scheduleInvalidate();
        armSilenceWatchdog();

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (!aborted) {
          const { done, value } = await reader.read();
          if (done) break;
          armSilenceWatchdog();

          buffer += decoder.decode(value, { stream: true });
          const blocks = buffer.split('\n\n');
          buffer = blocks.pop() ?? '';
          for (const block of blocks) {
            const event = parsePositionEvent(block);
            if (event) handlePosition(event);
          }
        }
      } catch {
        // Fall through to the reconnect below.
      } finally {
        if (silenceTimer) clearTimeout(silenceTimer);
        setRepLocationStreamConnected(false);
      }

      if (!aborted) {
        reconnectTimer = setTimeout(() => void connect(), reconnectDelayMs(attempt));
        attempt += 1;
      }
    }

    void connect();

    return () => {
      aborted = true;
      controller?.abort();
      setRepLocationStreamConnected(false);
      if (invalidateTimer) clearTimeout(invalidateTimer);
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (silenceTimer) clearTimeout(silenceTimer);
    };
  }, [enabled, getToken, orgId, activeClerkOrganizationId, queryClient, maxAgeHours]);
}
