'use client';

import { useMemo } from 'react';
import { useSessionSync, useUserTarget } from '@/api/hooks';
import { canFetchProfileSales } from '@/lib/dashboard-profile-sales-gate';
import { getReportsDataScope, type ReportsDataScope } from '@/lib/access';

const SALES_WORKFORCE = new Set(['internal_sales', 'external_sales']);

export function isSalesWorkforce(workforceType: string | null | undefined): boolean {
  return SALES_WORKFORCE.has((workforceType ?? '').toLowerCase().trim());
}

export interface DashboardSalesScope {
  scope: ReportsDataScope;
  /** True when the sales KPI cards, pace chart and trend charts should render. */
  showSales: boolean;
  /** True while the self-scope target lookup that decides `showSales` is still loading. */
  isResolving: boolean;
  userRef: string | null;
}

/**
 * Whether the signed-in user sees sales figures on the dashboard, and at which scope.
 * Org and team viewers always see sales. Self viewers see sales when they are sales
 * workforce or have an ERP rep code and target period on their profile.
 */
export function useDashboardSalesScope(enabled: boolean): DashboardSalesScope {
  const { backendUserData } = useSessionSync();
  const userRef = backendUserData?.uid != null ? String(backendUserData.uid) : null;
  const scope = getReportsDataScope(backendUserData?.accessLevel, backendUserData);
  const isSelf = scope === 'self';
  const isSales = isSalesWorkforce(backendUserData?.workforceType);

  const targetQuery = useUserTarget(userRef, {
    enabled: enabled && isSelf && !isSales && userRef != null,
  });

  return useMemo(() => {
    if (!isSelf) return { scope, showSales: enabled, isResolving: false, userRef };
    if (isSales) return { scope, showSales: enabled, isResolving: false, userRef };
    const needsLookup = enabled && userRef != null;
    return {
      scope,
      showSales: needsLookup && canFetchProfileSales(targetQuery.data),
      isResolving: needsLookup && targetQuery.isLoading,
      userRef,
    };
  }, [scope, isSelf, isSales, enabled, userRef, targetQuery.data, targetQuery.isLoading]);
}
