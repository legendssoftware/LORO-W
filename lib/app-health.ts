const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4400';

export const APP_HEALTH_TIMEOUT_MS = 4_000;
export const APP_HEALTH_POLL_MS = 15_000;

export type AppHealthTone = 'good' | 'bad' | 'offline';

export type AppHealthProbeResult = {
  reachable: boolean;
  ok: boolean;
};

type HealthPayload = {
  ok?: unknown;
};

/**
 * Maps a probe to the header live indicator.
 * Green only when the server answers healthy; red for a bad payload or no connection.
 */
export function classifyAppHealth(input: {
  online: boolean;
  reachable: boolean;
  ok: boolean;
}): AppHealthTone {
  if (!input.online || !input.reachable) return 'offline';
  if (!input.ok) return 'bad';
  return 'good';
}

async function fetchWithTimeout(
  url: string,
  timeoutMs: number,
  signal?: AbortSignal,
): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  const onAbort = () => controller.abort();
  signal?.addEventListener('abort', onAbort);
  try {
    return await fetch(url, {
      method: 'GET',
      cache: 'no-store',
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener('abort', onAbort);
  }
}

/**
 * Pings the public `/health` route. Falls back to `/` when an older API has no health route.
 */
export async function probeAppHealth(signal?: AbortSignal): Promise<AppHealthProbeResult> {
  try {
    const health = await fetchWithTimeout(`${API_URL}/health`, APP_HEALTH_TIMEOUT_MS, signal);
    if (health.status === 404) {
      const root = await fetchWithTimeout(`${API_URL}/`, APP_HEALTH_TIMEOUT_MS, signal);
      return { reachable: root.ok, ok: root.ok };
    }
    if (!health.ok) return { reachable: true, ok: false };
    const payload = (await health.json()) as HealthPayload;
    return { reachable: true, ok: payload.ok === true };
  } catch {
    return { reachable: false, ok: false };
  }
}
