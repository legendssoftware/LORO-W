'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useAuth } from '@clerk/nextjs';
import { useTranslation } from 'react-i18next';
import { driver, type Driver } from 'driver.js';
import 'driver.js/dist/driver.css';
import { useSidebar } from '@/components/ui/sidebar';
import { usePerformanceWarningPendingSafe } from '@/contexts/performance-warning-pending-context';
import { useNavigationTourGateSafe } from '@/contexts/navigation-tour-gate-context';
import {
  areNavigationTourTargetsReady,
  buildNavigationTourSteps,
  SEL_HEADER_USER_PROFILE,
} from '@/lib/build-navigation-tour-steps';
import {
  NAVIGATION_TOUR_PAUSE_EVENT,
  readNavigationTourState,
  writeNavigationTourState,
} from '@/lib/navigation-tour-storage';
import { scheduleTourWhenReady } from '@/lib/schedule-tour-when-ready';
import { tourButtonLabels } from '@/lib/page-tour-driver-options';

const DRIVER_TOUR_POPOVER_CLASS = 'loro-driver-tour';

function ensureSidebarOpen(options: {
  isMobile: boolean;
  open: boolean;
  openMobile: boolean;
  setOpen: (open: boolean) => void;
  setOpenMobile: (open: boolean) => void;
}): void {
  if (options.isMobile) {
    if (!options.openMobile) options.setOpenMobile(true);
    return;
  }
  if (!options.open) options.setOpen(true);
}

/**
 * Driver.js treats a position:fixed ancestor as fully on screen, so it never
 * scrolls the sidebar's own overflow. Move the target into that scroller
 * before the spotlight is measured.
 */
function scrollElementIntoSidebar(node: Element | undefined): void {
  if (!(node instanceof HTMLElement)) return;
  const scroller = node.closest('[data-sidebar="content"]');
  if (!(scroller instanceof HTMLElement) || scroller === node) return;

  const scrollerRect = scroller.getBoundingClientRect();
  const nodeRect = node.getBoundingClientRect();
  const topWithin = nodeRect.top - scrollerRect.top + scroller.scrollTop;
  const visibleHeight = Math.min(nodeRect.height, scroller.clientHeight);
  const centered = topWithin - (scroller.clientHeight - visibleHeight) / 2;
  scroller.scrollTop = Math.max(0, centered);
}

function stepSelector(step: { element?: unknown } | undefined): string {
  return typeof step?.element === 'string' ? step.element : '';
}

function setNavTourDataset(active: boolean): void {
  if (active) {
    document.body.dataset.navTour = 'active';
    return;
  }
  delete document.body.dataset.navTour;
}

/**
 * Optional first-run walkthrough of every visible sidebar link, theme, and
 * Clerk profile controls. Close or Esc pauses; the tour resumes later from
 * the same step. Page tours only wait while this overlay is actively showing.
 */
export function NavigationTour() {
  const { t } = useTranslation('screens');
  const { t: tCommon } = useTranslation('common');
  const { isLoaded, isSignedIn, userId } = useAuth();
  const blockTours = usePerformanceWarningPendingSafe().deferToursAndSalesBenchmarks;
  const {
    navigationTourComplete,
    markNavigationTourComplete,
    setNavigationTourActive,
  } = useNavigationTourGateSafe();
  const sidebar = useSidebar();
  const sidebarRef = useRef(sidebar);
  const driverRef = useRef<Driver | null>(null);
  const repositionTimerRef = useRef<number | null>(null);
  const hasAttemptedStartRef = useRef(false);
  const wasCompletedRef = useRef(false);
  const programmaticDestroyRef = useRef(false);
  const tRef = useRef(t);
  const tCommonRef = useRef(tCommon);
  const setNavigationTourActiveRef = useRef(setNavigationTourActive);

  useEffect(() => {
    sidebarRef.current = sidebar;
    tRef.current = t;
    tCommonRef.current = tCommon;
    setNavigationTourActiveRef.current = setNavigationTourActive;
  });

  function setNavTourActive(active: boolean): void {
    setNavTourDataset(active);
    setNavigationTourActiveRef.current(active);
  }

  function openSidebarNow(): void {
    const current = sidebarRef.current;
    ensureSidebarOpen({
      isMobile: current.isMobile,
      open: current.open,
      openMobile: current.openMobile,
      setOpen: current.setOpen,
      setOpenMobile: current.setOpenMobile,
    });
  }

  function closeMobileSidebarForHeader(): void {
    const current = sidebarRef.current;
    if (current.isMobile && current.openMobile) {
      current.setOpenMobile(false);
    }
  }

  const shouldRun = useMemo(
    () =>
      Boolean(
        isLoaded &&
          isSignedIn &&
          userId &&
          !blockTours &&
          !navigationTourComplete
      ),
    [isLoaded, isSignedIn, userId, blockTours, navigationTourComplete]
  );

  useEffect(() => {
    function clearRepositionTimer(): void {
      if (repositionTimerRef.current === null) return;
      window.clearTimeout(repositionTimerRef.current);
      repositionTimerRef.current = null;
    }

    function prepareStep(
      element: Element | undefined,
      step: { element?: unknown } | undefined
    ): void {
      if (stepSelector(step) === SEL_HEADER_USER_PROFILE) {
        closeMobileSidebarForHeader();
      } else {
        openSidebarNow();
      }
      scrollElementIntoSidebar(element);
    }

    function scheduleReposition(activeDriver: Driver): void {
      clearRepositionTimer();
      const run = () => {
        if (!activeDriver.isActive()) return;
        scrollElementIntoSidebar(activeDriver.getActiveElement());
        activeDriver.refresh();
      };
      requestAnimationFrame(run);
      repositionTimerRef.current = window.setTimeout(() => {
        repositionTimerRef.current = null;
        run();
      }, 320);
    }

    if (!shouldRun || !userId) {
      hasAttemptedStartRef.current = false;
      wasCompletedRef.current = false;
      clearRepositionTimer();
      setNavTourActive(false);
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

    const stored = readNavigationTourState(userId);
    if (stored?.completed) {
      markNavigationTourComplete();
      return;
    }

    const resumeIndex = stored?.resumeIndex ?? 0;

    openSidebarNow();

    const cancelSchedule = scheduleTourWhenReady({
      areTargetsReady: () => {
        openSidebarNow();
        return areNavigationTourTargetsReady();
      },
      maxPollCount: 60,
      onReady: () => {
        openSidebarNow();
        const steps = buildNavigationTourSteps(tRef.current);
        if (steps.length === 0) {
          writeNavigationTourState(userId, {
            resumeIndex: 0,
            completed: true,
          });
          markNavigationTourComplete();
          return;
        }

        const boundedStartIndex = Math.min(
          Math.max(0, resumeIndex),
          Math.max(0, steps.length - 1)
        );

        writeNavigationTourState(userId, {
          resumeIndex: boundedStartIndex,
          completed: false,
        });

        const driverObj = driver({
          showProgress: true,
          smoothScroll: false,
          allowClose: true,
          overlayClickBehavior: 'none',
          showButtons: ['next', 'previous', 'close'],
          popoverClass: DRIVER_TOUR_POPOVER_CLASS,
          ...tourButtonLabels(tCommonRef.current),
          closeBtnLabel: tCommonRef.current('close'),
          steps,
          onHighlightStarted: (element, step) => {
            prepareStep(element, step);
          },
          onHighlighted: (element, step, { driver: activeDriver }) => {
            prepareStep(element, step);
            scheduleReposition(activeDriver);
            const activeIndex = activeDriver.getActiveIndex() ?? 0;
            writeNavigationTourState(userId, {
              resumeIndex: activeIndex,
              completed: false,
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
          onCloseClick: (_element, _step, { driver: activeDriver }) => {
            activeDriver.destroy();
          },
          onDestroyed: (_element, _step, { driver: activeDriver }) => {
            clearRepositionTimer();
            setNavTourActive(false);
            const finished = wasCompletedRef.current;
            wasCompletedRef.current = false;
            if (finished && !programmaticDestroyRef.current) {
              writeNavigationTourState(userId, {
                resumeIndex: 0,
                completed: true,
              });
              markNavigationTourComplete();
              return;
            }
            const activeIndex =
              activeDriver.getActiveIndex() ?? boundedStartIndex;
            writeNavigationTourState(userId, {
              resumeIndex: activeIndex,
              completed: false,
            });
          },
        });

        driverRef.current = driverObj;
        setNavTourActive(true);
        driverObj.drive(boundedStartIndex);
      },
    });

    const pauseTour = () => {
      driverRef.current?.destroy();
    };
    window.addEventListener(NAVIGATION_TOUR_PAUSE_EVENT, pauseTour);

    return () => {
      window.removeEventListener(NAVIGATION_TOUR_PAUSE_EVENT, pauseTour);
      cancelSchedule();
      clearRepositionTimer();
      setNavTourActive(false);
      programmaticDestroyRef.current = true;
      try {
        driverRef.current?.destroy();
      } finally {
        programmaticDestroyRef.current = false;
      }
      driverRef.current = null;
      hasAttemptedStartRef.current = false;
    };
  }, [shouldRun, userId, markNavigationTourComplete]);

  return null;
}
