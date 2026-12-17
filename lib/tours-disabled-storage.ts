'use client';

/**
 * Per-user "skip all tours" preference. Close or Esc only pauses a tour; this flag
 * stops the menu tour and every page tour from starting until it is cleared.
 */

export const TOURS_DISABLED_STORAGE_PREFIX = 'loro_tours_disabled_v1';

/** Fired by the tour popover "Skip all tours" button; the gate provider persists it. */
export const TOURS_SKIP_ALL_EVENT = 'loro-tours-skip-all';

function storageKey(userId: string): string {
  return `${TOURS_DISABLED_STORAGE_PREFIX}:${userId}`;
}

export function readToursDisabled(userId: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return localStorage.getItem(storageKey(userId)) === '1';
  } catch {
    return false;
  }
}

export function writeToursDisabled(userId: string, disabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    if (disabled) localStorage.setItem(storageKey(userId), '1');
    else localStorage.removeItem(storageKey(userId));
  } catch {
    // ignore storage quota / private mode
  }
}
