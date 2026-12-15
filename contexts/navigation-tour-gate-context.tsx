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
import { usePerformanceWarningPendingSafe } from '@/contexts/performance-warning-pending-context';

interface NavigationTourGateContextValue {
  /** True when the menu tour is finished (or storage already complete). */
  navigationTourComplete: boolean;
  /** True while the menu tour overlay is actively highlighting steps. */
  navigationTourActive: boolean;
  markNavigationTourComplete: () => void;
  setNavigationTourActive: (active: boolean) => void;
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

  useEffect(() => {
    if (!userId) {
      setNavigationTourComplete(false);
      setNavigationTourActiveState(false);
      return;
    }
    setNavigationTourComplete(isNavigationTourComplete(userId));
  }, [userId]);

  const markNavigationTourComplete = useCallback(() => {
    setNavigationTourComplete(true);
  }, []);

  const setNavigationTourActive = useCallback((active: boolean) => {
    setNavigationTourActiveState(active);
  }, []);

  const value = useMemo(
    () => ({
      navigationTourComplete,
      navigationTourActive,
      markNavigationTourComplete,
      setNavigationTourActive,
    }),
    [
      navigationTourComplete,
      navigationTourActive,
      markNavigationTourComplete,
      setNavigationTourActive,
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
      markNavigationTourComplete: () => undefined,
      setNavigationTourActive: () => undefined,
    };
  }
  return ctx;
}

/**
 * True when page-level tours must wait (performance deferral or active menu tour).
 * An unfinished menu tour no longer blocks page tours once it is paused or closed.
 */
export function usePageTourGate(): boolean {
  const { deferToursAndSalesBenchmarks } = usePerformanceWarningPendingSafe();
  const { navigationTourActive } = useNavigationTourGate();
  return deferToursAndSalesBenchmarks || navigationTourActive;
}

export function useNavigationTourGateSafe(): NavigationTourGateContextValue {
  return useNavigationTourGate();
}
