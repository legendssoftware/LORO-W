'use client';

/**
 * Once-until-version-bump storage for the optional sidebar navigation tour.
 * Close or Esc pauses and resumes later. Bump `NAVIGATION_TOUR_STORAGE_PREFIX`
 * when step copy or order changes so completed users see the new walkthrough.
 */

export const NAVIGATION_TOUR_STORAGE_PREFIX = 'loro_navigation_tour_v2';

/** Fired by the sidebar close control to pause the home menu tour and resume later. */
export const NAVIGATION_TOUR_PAUSE_EVENT = 'loro-nav-tour-pause';

export interface NavigationTourState {
  resumeIndex: number;
  completed: boolean;
}

function storageKey(userId: string): string {
  return `${NAVIGATION_TOUR_STORAGE_PREFIX}:${userId}`;
}

export function readNavigationTourState(
  userId: string
): NavigationTourState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(storageKey(userId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<NavigationTourState>;
    if (
      typeof parsed.resumeIndex !== 'number' ||
      typeof parsed.completed !== 'boolean'
    ) {
      return null;
    }
    return {
      resumeIndex: Math.max(0, Math.floor(parsed.resumeIndex)),
      completed: parsed.completed,
    };
  } catch {
    return null;
  }
}

export function writeNavigationTourState(
  userId: string,
  state: NavigationTourState
): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(storageKey(userId), JSON.stringify(state));
  } catch {
    // ignore storage quota / private mode
  }
}

export function isNavigationTourComplete(userId: string): boolean {
  return readNavigationTourState(userId)?.completed === true;
}
