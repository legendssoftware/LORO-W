'use client';

import { getCurrentYearMonth } from '@/lib/tour-period';

export interface TourMonthState {
  period: string;
  resumeIndex: number;
  completedThisMonth: boolean;
}

/**
 * Done on the last step marks the current calendar month complete so the auto-tour
 * does not run again until `period` rolls over. Close, Esc, or leaving the page
 * pauses and keeps `resumeIndex` so the tour resumes later.
 * Callers set `wasCompletedRef` before `destroy()` on the last step's Done button.
 * React effect teardown and other programmatic `destroy()` calls should set
 * `programmaticDestroyRef` first (progress is still saved).
 */
export function persistAfterDriverDestroyed(options: {
  userId: string;
  write: (userId: string, state: TourMonthState) => void;
  boundedStartIndex: number;
  getActiveIndex: () => number | undefined;
  wasCompletedRef: { current: boolean };
  programmaticDestroyRef: { current: boolean };
}): void {
  const periodNow = getCurrentYearMonth();
  const finished = options.wasCompletedRef.current;
  options.wasCompletedRef.current = false;

  if (finished && !options.programmaticDestroyRef.current) {
    options.write(options.userId, {
      period: periodNow,
      resumeIndex: 0,
      completedThisMonth: true,
    });
    return;
  }

  const activeIndex = options.getActiveIndex();
  const resumeIndex =
    typeof activeIndex === 'number' && Number.isFinite(activeIndex)
      ? Math.max(0, Math.floor(activeIndex))
      : options.boundedStartIndex;

  options.write(options.userId, {
    period: periodNow,
    resumeIndex,
    completedThisMonth: false,
  });
}
