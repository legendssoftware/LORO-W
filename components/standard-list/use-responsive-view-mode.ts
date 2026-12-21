'use client';

import { useCallback, useSyncExternalStore } from 'react';
import { useIsMobile } from '@/hooks/use-mobile';
import type { StandardListViewMode } from './list-view-toggle';

const STORAGE_PREFIX = 'loro:view-mode:';
const listeners = new Set<() => void>();

function subscribe(callback: () => void) {
  listeners.add(callback);
  window.addEventListener('storage', callback);
  return () => {
    listeners.delete(callback);
    window.removeEventListener('storage', callback);
  };
}

/** Fallback when localStorage is unavailable (e.g. private mode). */
const memoryModes = new Map<string, StandardListViewMode>();

function readStoredMode(key: string): StandardListViewMode | null {
  try {
    const value = window.localStorage.getItem(key);
    if (value === 'grid' || value === 'list') return value;
  } catch {
    // Fall through to the in-memory choice.
  }
  return memoryModes.get(key) ?? null;
}

/**
 * Grid/list mode for list pages. Small screens default to `list`, larger screens to
 * `desktopDefault`; an explicit choice is saved per page and per breakpoint.
 * @param pageKey Stable page id, e.g. `documents`.
 * @param desktopDefault Mode used from `md` up until the user picks one.
 */
export function useResponsiveViewMode(
  pageKey: string,
  desktopDefault: StandardListViewMode = 'grid'
): [StandardListViewMode, (mode: StandardListViewMode) => void] {
  const isMobile = useIsMobile();
  const storageKey = `${STORAGE_PREFIX}${pageKey}:${isMobile ? 'mobile' : 'desktop'}`;
  const stored = useSyncExternalStore(
    subscribe,
    () => readStoredMode(storageKey),
    () => null
  );

  const setViewMode = useCallback(
    (mode: StandardListViewMode) => {
      memoryModes.set(storageKey, mode);
      try {
        window.localStorage.setItem(storageKey, mode);
      } catch {
        // Keep the in-memory choice only.
      }
      listeners.forEach((listener) => listener());
    },
    [storageKey]
  );

  return [stored ?? (isMobile ? 'list' : desktopDefault), setViewMode];
}
