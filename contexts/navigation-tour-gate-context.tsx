'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useAuth } from '@clerk/nextjs';
import { isNavigationTourComplete } from '@/lib/navigation-tour-storage';
import {
  readToursDisabled,
  TOURS_SKIP_ALL_EVENT,
  writeToursDisabled,
} from '@/lib/tours-disabled-storage';
import { usePerformanceWarningPendingSafe } from '@/contexts/performance-warning-pending-context';
import { useIsMobile } from '@/hooks/use-mobile';

interface NavigationTourGateContextValue {
  /** True when the menu tour is finished (or storage already complete). */
  navigationTourComplete: boolean;
  /** True while the menu tour overlay is actively highlighting steps. */
  navigationTourActive: boolean;
  /** True when the user chose "Skip all tours"; no tour starts until restarted. */
  toursDisabled: boolean;
  markNavigationTourComplete: () => void;
  setNavigationTourActive: (active: boolean) => void;
  skipAllTours: () => void;
  restartTours: () => void;
}

const NavigationTourGateContext =
  createContext<NavigationTourGateContextValue | null>(null);

/**
 * Tracks menu-tour completion and whether its overlay is currently active
 * so page tours can avoid overlapping driver.js instances.
 */
export function NavigationTourGateProvider({
  children,
}: {
  children: ReactNode;
}) {
  const { userId } = useAuth();
  const [navigationTourComplete, setNavigationTourComplete] = useState(false);
  const [navigationTourActive, setNavigationTourActiveState] = useState(false);
  const [toursDisabled, setToursDisabled] = useState(false);

  useEffect(() => {
    if (!userId) {
      setNavigationTourComplete(false);
      setNavigationTourActiveState(false);
      setToursDisabled(false);
      return;
    }
    setNavigationTourComplete(isNavigationTourComplete(userId));
    setToursDisabled(readToursDisabled(userId));
  }, [userId]);

  const markNavigationTourComplete = useCallback(() => {
    setNavigationTourComplete(true);
  }, []);

  const setNavigationTourActive = useCallback((active: boolean) => {
    setNavigationTourActiveState(active);
  }, []);

  const skipAllTours = useCallback(() => {
    if (userId) writeToursDisabled(userId, true);
    setToursDisabled(true);
    setNavigationTourActiveState(false);
  }, [userId]);

  const restartTours = useCallback(() => {
    if (userId) writeToursDisabled(userId, false);
    setToursDisabled(false);
  }, [userId]);

  useEffect(() => {
    window.addEventListener(TOURS_SKIP_ALL_EVENT, skipAllTours);
    return () => window.removeEventListener(TOURS_SKIP_ALL_EVENT, skipAllTours);
  }, [skipAllTours]);

  const value = useMemo(
    () => ({
      navigationTourComplete,
      navigationTourActive,
      toursDisabled,
      markNavigationTourComplete,
      setNavigationTourActive,
      skipAllTours,
      restartTours,
    }),
    [
      navigationTourComplete,
      navigationTourActive,
      toursDisabled,
      markNavigationTourComplete,
      setNavigationTourActive,
      skipAllTours,
      restartTours,
    ],
  );

  return (
    <NavigationTourGateContext.Provider value={value}>
      {children}
    </NavigationTourGateContext.Provider>
  );
}

function useNavigationTourGate(): NavigationTourGateContextValue {
  const ctx = useContext(NavigationTourGateContext);
  if (!ctx) {
    return {
      navigationTourComplete: true,
      navigationTourActive: false,
      toursDisabled: false,
      markNavigationTourComplete: () => undefined,
      setNavigationTourActive: () => undefined,
      skipAllTours: () => undefined,
      restartTours: () => undefined,
    };
  }
  return ctx;
}

/**
 * True when page-level tours must wait (mobile viewport, performance deferral,
 * active menu tour, or the user skipped all tours).
 * An unfinished menu tour no longer blocks page tours once it is paused or closed.
 */
export function usePageTourGate(): boolean {
  const isMobile = useIsMobile();
  const { deferToursAndSalesBenchmarks } = usePerformanceWarningPendingSafe();
  const { navigationTourActive, toursDisabled } = useNavigationTourGate();
  return (
    isMobile ||
    deferToursAndSalesBenchmarks ||
    navigationTourActive ||
    toursDisabled
  );
}

export function useNavigationTourGateSafe(): NavigationTourGateContextValue {
  return useNavigationTourGate();
}
