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
  /** True when the mandatory menu tour is finished (or storage already complete). */
  navigationTourComplete: boolean;
  markNavigationTourComplete: () => void;
}

const NavigationTourGateContext =
  createContext<NavigationTourGateContextValue | null>(null);

/**
 * Tracks whether the sidebar navigation tour has finished so page tours can wait.
 */
export function NavigationTourGateProvider({
  children,
}: {
  children: ReactNode;
}) {
  const { userId } = useAuth();
  const [navigationTourComplete, setNavigationTourComplete] = useState(false);

  useEffect(() => {
    if (!userId) {
      setNavigationTourComplete(false);
      return;
    }
    setNavigationTourComplete(isNavigationTourComplete(userId));
  }, [userId]);

  const markNavigationTourComplete = useCallback(() => {
    setNavigationTourComplete(true);
  }, []);

  const value = useMemo(
    () => ({
      navigationTourComplete,
      markNavigationTourComplete,
    }),
    [navigationTourComplete, markNavigationTourComplete]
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
      markNavigationTourComplete: () => undefined,
    };
  }
  return ctx;
}

/**
 * True when page-level tours must wait (performance deferral or unfinished menu tour).
 */
export function usePageTourGate(): boolean {
  const { deferToursAndSalesBenchmarks } = usePerformanceWarningPendingSafe();
  const { navigationTourComplete } = useNavigationTourGate();
  return deferToursAndSalesBenchmarks || !navigationTourComplete;
}

export function useNavigationTourGateSafe(): NavigationTourGateContextValue {
  return useNavigationTourGate();
}
