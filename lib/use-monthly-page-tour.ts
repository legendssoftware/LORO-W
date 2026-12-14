'use client';

import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { driver, type DriveStep, type Driver } from 'driver.js';
import 'driver.js/dist/driver.css';
import { getCurrentYearMonth } from '@/lib/tour-period';
import {
  persistAfterDriverDestroyed,
  type TourMonthState,
} from '@/lib/tour-monthly-persist';
import { scheduleTourWhenReady } from '@/lib/schedule-tour-when-ready';

const DRIVER_TOUR_POPOVER_CLASS = 'loro-driver-tour';

/** Next, Previous, and Done from the common catalog. Pass the `common` translator. */
export function tourButtonLabels(t: TFunction): {
  nextBtnText: string;
  prevBtnText: string;
  doneBtnText: string;
} {
  return {
    nextBtnText: t('next'),
    prevBtnText: t('previous'),
    doneBtnText: t('done'),
  };
}

export interface MonthlyPageTourOptions {
  enabled: boolean;
  userId: string | null | undefined;
  read: (userId: string) => TourMonthState | null;
  write: (userId: string, state: TourMonthState) => void;
  areTargetsReady: () => boolean;
  getSteps: () => DriveStep[];
  /** Runs when a step is shown. Use it to open a tab before the anchor exists. */
  onHighlight?: (stepElement: string, activeDriver: Driver) => void;
  /** How many 250ms polls to wait for anchors. Default is 40 (about 10s). */
  maxPollCount?: number;
}

function activeStepElement(activeDriver: Driver): string {
  const step = activeDriver.getActiveStep();
  return typeof step?.element === 'string' ? step.element : '';
}

/**
 * Starts a monthly driver.js tour once `enabled` and the DOM anchors are ready.
 * Done on the last step marks the month complete. Page tours cannot be paused;
 * only the home menu tour keeps a step to resume later.
 */
export function useMonthlyPageTour({
  enabled,
  userId,
  read,
  write,
  areTargetsReady,
  getSteps,
  onHighlight,
  maxPollCount,
}: MonthlyPageTourOptions): void {
  const { t: tCommon } = useTranslation('common');
  const tCommonRef = useRef(tCommon);
  const driverRef = useRef<Driver | null>(null);
  const hasAttemptedStartRef = useRef(false);
  const wasCompletedRef = useRef(false);
  const programmaticDestroyRef = useRef(false);
  const onHighlightRef = useRef(onHighlight);
  const areTargetsReadyRef = useRef(areTargetsReady);
  const getStepsRef = useRef(getSteps);
  const readRef = useRef(read);
  const writeRef = useRef(write);
  const maxPollCountRef = useRef(maxPollCount);

  useEffect(() => {
    tCommonRef.current = tCommon;
    maxPollCountRef.current = maxPollCount;
    onHighlightRef.current = onHighlight;
    areTargetsReadyRef.current = areTargetsReady;
    getStepsRef.current = getSteps;
    readRef.current = read;
    writeRef.current = write;
  });

  useEffect(() => {
    if (!enabled || !userId) {
      hasAttemptedStartRef.current = false;
      wasCompletedRef.current = false;
      programmaticDestroyRef.current = true;
      try {
        driverRef.current?.destroy();
      } finally {
        programmaticDestroyRef.current = false;
      }
      driverRef.current = null;
      return;
    }
    if (hasAttemptedStartRef.current) return;
    hasAttemptedStartRef.current = true;

    const period = getCurrentYearMonth();
    const stored = readRef.current(userId);
    const currentState = stored ?? {
      period,
      resumeIndex: 0,
      completedThisMonth: false,
    };

    if (currentState.period !== period) {
      currentState.period = period;
      currentState.resumeIndex = 0;
      currentState.completedThisMonth = false;
    }

    if (currentState.completedThisMonth) return;

    const cancelSchedule = scheduleTourWhenReady({
      areTargetsReady: () => areTargetsReadyRef.current(),
      maxPollCount: maxPollCountRef.current,
      onReady: () => {
        const steps = getStepsRef.current();
        const boundedStartIndex = 0;

        writeRef.current(userId, {
          period,
          resumeIndex: 0,
          completedThisMonth: false,
        });

        const driverObj = driver({
          showProgress: true,
          smoothScroll: true,
          allowClose: false,
          overlayClickBehavior: 'none',
          showButtons: ['next', 'previous'],
          popoverClass: DRIVER_TOUR_POPOVER_CLASS,
          ...tourButtonLabels(tCommonRef.current),
          steps,
          onHighlighted: (_element, _step, { driver: activeDriver }) => {
            const stepElement = activeStepElement(activeDriver);
            onHighlightRef.current?.(stepElement, activeDriver);
            if (stepElement) {
              const node = document.querySelector(stepElement);
              if (node instanceof HTMLElement) {
                node.scrollIntoView({ block: 'center', inline: 'nearest' });
                requestAnimationFrame(() => {
                  if (activeDriver.isActive()) activeDriver.refresh();
                });
              }
            }
            writeRef.current(userId, {
              period: getCurrentYearMonth(),
              resumeIndex: 0,
              completedThisMonth: false,
            });
          },
          onNextClick: (_element, _step, { driver: activeDriver }) => {
            if (activeDriver.isLastStep()) {
              wasCompletedRef.current = true;
              activeDriver.destroy();
              return;
            }
            activeDriver.moveNext();
          },
          onPrevClick: (_element, _step, { driver: activeDriver }) => {
            activeDriver.movePrevious();
          },
          onDestroyed: (_element, _step, { driver: activeDriver }) => {
            persistAfterDriverDestroyed({
              userId,
              write: writeRef.current,
              boundedStartIndex,
              getActiveIndex: () => activeDriver.getActiveIndex(),
              wasCompletedRef,
              programmaticDestroyRef,
            });
          },
        });

        driverRef.current = driverObj;
        driverObj.drive(boundedStartIndex);
      },
    });

    return () => {
      cancelSchedule();
      programmaticDestroyRef.current = true;
      try {
        driverRef.current?.destroy();
      } finally {
        programmaticDestroyRef.current = false;
      }
      driverRef.current = null;
      wasCompletedRef.current = false;
    };
  }, [enabled, userId]);
}
