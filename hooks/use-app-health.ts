'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import {
  APP_HEALTH_POLL_MS,
  classifyAppHealth,
  probeAppHealth,
  type AppHealthTone,
} from '@/lib/app-health';

function subscribeOnline(onStoreChange: () => void): () => void {
  window.addEventListener('online', onStoreChange);
  window.addEventListener('offline', onStoreChange);
  return () => {
    window.removeEventListener('online', onStoreChange);
    window.removeEventListener('offline', onStoreChange);
  };
}

function getOnlineSnapshot(): boolean {
  return navigator.onLine;
}

function getOnlineServerSnapshot(): boolean {
  return true;
}

function browserOnline(): boolean {
  if (typeof navigator === 'undefined') return true;
  return navigator.onLine;
}

/**
 * Polls the API health route so the header date/live pill can show green or red.
 */
export function useAppHealth(): { tone: AppHealthTone; checking: boolean } {
  const online = useSyncExternalStore(subscribeOnline, getOnlineSnapshot, getOnlineServerSnapshot);
  const [reachable, setReachable] = useState(false);
  const [ok, setOk] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();

    async function runProbe() {
      await Promise.resolve();
      if (cancelled) return;
      if (!browserOnline()) {
        if (!cancelled) {
          setReachable(false);
          setOk(false);
          setChecking(false);
        }
        return;
      }
      const result = await probeAppHealth(controller.signal);
      if (cancelled) return;
      setReachable(result.reachable);
      setOk(result.ok);
      setChecking(false);
    }

    void runProbe();
    const timer = window.setInterval(() => {
      void runProbe();
    }, APP_HEALTH_POLL_MS);

    return () => {
      cancelled = true;
      controller.abort();
      window.clearInterval(timer);
    };
  }, [online]);

  return {
    tone: classifyAppHealth({ online, reachable, ok }),
    checking,
  };
}
