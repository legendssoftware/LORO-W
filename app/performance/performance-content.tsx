'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { AlertTriangle } from 'lucide-react';
import {
  performanceQueryKeys,
  usePerformanceDashboard,
  usePerformanceMasterData,
} from '@/api/hooks/use-performance-dashboard';
import { consolidatedIncomeStatementQueryKeys } from '@/api/hooks/use-consolidated-income-statement';
import { useSessionSync, useTokenReady } from '@/api/hooks';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { LoadingSpinner } from '@/components/loading-spinner';
import { canAccessPerformanceTracker } from '@/lib/access';
import { appPageMainClass, appPageScrollWrapClass } from '@/lib/page-shell';
import { cn } from '@/lib/utils';
import { ATT_CHART_HSL } from '@/lib/chart-colors';
import { FALLBACK_COUNTRY_NAMES } from './lib/constants';
import { selectHasActiveFilters } from './lib/performance-filters';
import { usePerformanceFilters } from './lib/use-performance-filters';
import { mapSalespersonChartNames } from './lib/salesperson-names';
import dynamic from 'next/dynamic';
import { PerformanceToolbar } from './components/performance-toolbar';
import { PerformanceFiltersDialog } from './components/performance-filters-dialog';
import { PerformanceTargetCard } from './components/performance-target-card';
import { PerformanceGpCard } from './components/performance-gp-card';
import { useTranslation } from 'react-i18next';

const PerformanceAreaChartCard = dynamic(
  () => import('./components/performance-charts').then((m) => m.PerformanceAreaChartCard),
  { ssr: false },
);
const PerformanceBarChartCard = dynamic(
  () => import('./components/performance-charts').then((m) => m.PerformanceBarChartCard),
  { ssr: false },
);
const PerformancePieChartCard = dynamic(
  () => import('./components/performance-charts').then((m) => m.PerformancePieChartCard),
  { ssr: false },
);
const PerformanceStoreYtdChart = dynamic(
  () => import('./components/performance-store-ytd-chart').then((m) => m.PerformanceStoreYtdChart),
  { ssr: false },
);
const PerformanceSalesPaceChart = dynamic(
  () => import('./components/performance-sales-pace-chart').then((m) => m.PerformanceSalesPaceChart),
  { ssr: false },
);
const PerformanceSalesPerStoreTable = dynamic(
  () =>
    import('./components/performance-sales-per-store-table').then(
      (m) => m.PerformanceSalesPerStoreTable,
    ),
  { ssr: false },
);
const PerformanceDailySalesTable = dynamic(
  () =>
    import('./components/performance-daily-sales-table').then((m) => m.PerformanceDailySalesTable),
  { ssr: false },
);
const PerformanceBranchCategoryTable = dynamic(
  () =>
    import('./components/performance-branch-category-table').then(
      (m) => m.PerformanceBranchCategoryTable,
    ),
  { ssr: false },
);
const PerformanceConsolidatedStatement = dynamic(
  () =>
    import('./components/performance-consolidated-statement').then(
      (m) => m.PerformanceConsolidatedStatement,
    ),
  { ssr: false },
);

export function PerformanceContent() {
  const { t } = useTranslation('screens');
  const router = useRouter();
  const { isTokenReady } = useTokenReady();
  const { backendUserData, isSyncing } = useSessionSync();
  const queryClient = useQueryClient();
  const {
    filters,
    setFilters,
    resetFilters,
    setDateRange,
    skipCache,
    setSkipCache,
    hydrated,
  } = usePerformanceFilters();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [showConsolidatedView, setShowConsolidatedView] = useState(false);
  const paceSkipCacheRef = useRef(false);
  const cachedOnOpen = useRef<boolean | null>(null);
  if (hydrated && cachedOnOpen.current === null) {
    cachedOnOpen.current = Boolean(
      queryClient.getQueryData(performanceQueryKeys.dashboard(filters, false))
    );
  }
  const isRevisit = cachedOnOpen.current === true;

  const canAccess = canAccessPerformanceTracker(backendUserData);
  const hasActiveFilters = selectHasActiveFilters(filters);

  const dashboardQuery = usePerformanceDashboard({
    filters,
    enabled: hydrated && canAccess && !showConsolidatedView,
    skipCache,
  });
  const masterQuery = usePerformanceMasterData({
    filters,
    enabled: hydrated && canAccess,
  });

  const dashboardData = dashboardQuery.data;
  const masterData = dashboardData?.masterData ?? masterQuery.data;
  const currency = dashboardData?.currency?.symbol || 'R';
  const summary = dashboardData?.summary;
  const charts = dashboardData?.charts;
  const salespersonBars = useMemo(
    () => mapSalespersonChartNames(charts?.salesBySalesperson?.data, masterData),
    [charts?.salesBySalesperson?.data, masterData]
  );

  useEffect(() => {
    if (skipCache && dashboardQuery.isSuccess && dashboardQuery.data) {
      paceSkipCacheRef.current = false;
      queryClient.setQueryData(
        performanceQueryKeys.dashboard(filters, false),
        dashboardQuery.data
      );
      setSkipCache(false);
    }
  }, [skipCache, dashboardQuery.isSuccess, dashboardQuery.data, filters, queryClient, setSkipCache]);

  useEffect(() => {
    if (!isTokenReady || isSyncing || !hydrated) return;
    if (!canAccess) router.replace('/dashboard');
  }, [canAccess, hydrated, isSyncing, isTokenReady, router]);

  if (!isTokenReady || isSyncing || !hydrated) {
    return (
      <div className={appPageScrollWrapClass}>
        <main className={cn(appPageMainClass, 'flex min-h-0 flex-1 flex-col')}>
          <LoadingSpinner wrapperClassName="py-24" />
        </main>
      </div>
    );
  }

  if (!canAccess) {
    return (
      <div className={appPageScrollWrapClass}>
        <main className={cn(appPageMainClass, 'flex min-h-0 flex-1 flex-col')}>
          <LoadingSpinner wrapperClassName="py-24" />
        </main>
      </div>
    );
  }

  const hasData = (dashboardData?.metadata?.recordCount ?? 0) > 0;
  const errorMessage =
    dashboardQuery.error instanceof Error
      ? dashboardQuery.error.message
      : t('chrome.performance.loadFailed');

  return (
    <div className={appPageScrollWrapClass} data-slot="performance-page">
      <main className={cn(appPageMainClass, 'flex min-h-0 flex-1 flex-col gap-4')}>
        <div className="mb-1 flex shrink-0 flex-col gap-1" data-tour="performance-page-header">
          <h1 className="text-xl font-semibold text-foreground sm:text-2xl">
            {showConsolidatedView ? t('pages.performance.consolidated') : t('pages.performance.title')}
          </h1>
          <p className="text-xs text-muted-foreground sm:text-sm">
            {showConsolidatedView
              ? t('pages.performance.consolidatedSubtitle')
              : t('pages.performance.subtitle')}
          </p>
        </div>

        <PerformanceToolbar
          filters={filters}
          hasActiveFilters={hasActiveFilters}
          showConsolidatedView={showConsolidatedView}
          emphasizeRefresh={isRevisit}
          isRefetching={dashboardQuery.isFetching}
          onToggleFilters={() => setFiltersOpen(true)}
          onToggleConsolidatedView={() => setShowConsolidatedView((v) => !v)}
          onRefresh={() => {
            paceSkipCacheRef.current = true;
            setSkipCache(true);
            void queryClient.invalidateQueries({ queryKey: performanceQueryKeys.all });
            void queryClient.invalidateQueries({
              queryKey: consolidatedIncomeStatementQueryKeys.all,
            });
            void dashboardQuery.refetch();
          }}
          onClearFilters={resetFilters}
          onDateRangeChange={setDateRange}
        />

        {dashboardQuery.isError && !showConsolidatedView ? (
          <Alert variant="destructive">
            <AlertTriangle />
            <AlertTitle>{t('chrome.performance.loadFailed')}</AlertTitle>
            <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
              <span>{errorMessage}</span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => void dashboardQuery.refetch()}
              >
                {t('actions.retry')}
              </Button>
            </AlertDescription>
          </Alert>
        ) : null}

        {showConsolidatedView ? (
          <PerformanceConsolidatedStatement filters={filters} enabled={hydrated} />
        ) : dashboardQuery.isLoading && !dashboardData ? (
          <div className="rounded-xl border bg-card py-16" data-tour="performance-loading">
            <LoadingSpinner />
            <p className="mt-3 text-center text-sm text-muted-foreground">
              Loading performance data…
            </p>
          </div>
        ) : (
          <>
            <div className="flex flex-col gap-4" data-tour="performance-summary">
            {summary ? (
              <PerformanceTargetCard
                achieved={
                  dashboardData?.revenueChartConsolidated?.totalRevenue ?? summary.totalRevenue
                }
                target={
                  dashboardData?.revenueChartConsolidated?.totalTarget ?? summary.totalTarget
                }
                currency={currency}
                dateRange={filters.dateRange}
                footerCountries={(() => {
                  const apiCountries = dashboardData?.revenueChartConsolidated?.countries;
                  if (apiCountries && apiCountries.length > 0) return apiCountries;
                  if (!filters.countries?.length) return [...FALLBACK_COUNTRY_NAMES];
                  return undefined;
                })()}
              />
            ) : null}

            {summary?.totalGP != null ? (
              <PerformanceGpCard
                totalGP={summary.totalGP}
                totalRevenue={summary.totalRevenue}
                currency={currency}
                dateRange={filters.dateRange}
              />
            ) : null}
            </div>

            <PerformanceSalesPaceChart filters={filters} skipCacheRef={paceSkipCacheRef} />

            <div className="grid min-w-0 gap-4 lg:grid-cols-2" data-tour="performance-charts">
              {charts?.salesByCategory?.data?.length ? (
                <PerformancePieChartCard
                  title={t('pages.performance.salesByCategory')}
                  description={t('pages.performance.salesByCategoryHint')}
                  data={charts.salesByCategory.data}
                  currency={currency}
                />
              ) : null}

              {charts?.branchPerformance?.data?.length ? (
                <PerformanceBarChartCard
                  title={t('pages.performance.topBranch')}
                  description={t('pages.performance.topBranchHint')}
                  data={charts.branchPerformance.data}
                />
              ) : null}

              {charts?.customerComposition?.data?.length ? (
                <PerformancePieChartCard
                  title={t('pages.performance.paymentMethods')}
                  description={t('pages.performance.paymentMethodsHint')}
                  data={charts.customerComposition.data}
                  currency={currency}
                />
              ) : null}

              {charts?.topProducts?.data?.length ? (
                <PerformanceBarChartCard
                  title={t('pages.performance.salesPerProduct')}
                  description={t('pages.performance.salesPerProductHint')}
                  data={charts.topProducts.data}
                  fill={ATT_CHART_HSL.c1}
                />
              ) : null}

              {salespersonBars.length > 0 ? (
                <PerformanceBarChartCard
                  title={t('pages.performance.salesPerPerson')}
                  description={t('pages.performance.salesPerPersonHint')}
                  data={salespersonBars}
                  fill={ATT_CHART_HSL.c3}
                />
              ) : null}

              {charts?.hourlySales?.data?.length ? (
                <PerformanceAreaChartCard
                  title={t('pages.performance.hourly')}
                  description={t('pages.performance.hourlyHint')}
                  data={charts.hourlySales.data}
                />
              ) : null}

              {charts?.gpTrend?.data?.length ? (
                <PerformanceAreaChartCard
                  title={t('pages.performance.gpTrend')}
                  description={t('pages.performance.gpTrendHint')}
                  data={charts.gpTrend.data}
                />
              ) : null}
            </div>

            <PerformanceStoreYtdChart filters={filters} masterData={masterData} />
            <PerformanceSalesPerStoreTable dashboardData={dashboardData} />
            <PerformanceDailySalesTable dashboardData={dashboardData} filters={filters} />
            <PerformanceBranchCategoryTable dashboardData={dashboardData} />

            {!hasData && !dashboardQuery.isLoading ? (
              <div className="rounded-xl border bg-card p-8 text-center">
                <p className="font-medium">{t('chrome.performance.noData')}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {t('chrome.performance.adjustFilters')}
                </p>
              </div>
            ) : null}
          </>
        )}

        <PerformanceFiltersDialog
          open={filtersOpen}
          onOpenChange={setFiltersOpen}
          currentFilters={filters}
          masterData={masterData}
          onApply={(next) => {
            setFilters(next);
            void queryClient.invalidateQueries({ queryKey: performanceQueryKeys.all });
          }}
        />
      </main>
    </div>
  );
}
