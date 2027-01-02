'use client';

import { useMemo } from 'react';
import { Banknote, CreditCard, Percent, ShoppingCart, TrendingUp } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { usePerformanceDashboard } from '@/api/hooks/use-performance-dashboard';
import type { PerformanceChartPoint, PerformanceFilters } from '@/api/types/reports-performance';
import type { KpiRailCard, StatCardMiniBar, StatCardMiniDonutSlice } from '@/components/dashboard-kit';
import { formatPerformanceInteger, formatPerformanceMoney, formatPerformancePercent } from '@/app/performance/lib/format';
import { getPerformanceDatePresets } from '@/app/performance/lib/dates';
import type { ReportsDataScope } from '@/lib/access';
import { PROGRESS_CHART_COLOR, TARGET_CHART_COLOR } from '@/lib/target-progress-colors';

const GP_GOOD_FROM = 15;
const DONUT_COLORS = ['var(--chart-1)', 'var(--chart-5)', 'var(--chart-3)', 'var(--chart-2)', 'var(--chart-4)'] as const;

/** Month-to-date filters. The server narrows them to the caller's scope. */
export function useMonthToDateSalesFilters(): PerformanceFilters {
  return useMemo(() => {
    const preset = getPerformanceDatePresets().find((p) => p.id === 'thisMonth');
    return preset ? { dateRange: { startDate: preset.startDate, endDate: preset.endDate } } : {};
  }, []);
}

interface SalesKpiOptions {
  enabled: boolean;
  scope: ReportsDataScope;
}

function paymentDonut(points: readonly PerformanceChartPoint[]): StatCardMiniDonutSlice[] {
  return [...points]
    .filter((point) => point.value > 0)
    .sort((left, right) => right.value - left.value)
    .slice(0, 5)
    .map((point, index) => ({
      label: point.label || '—',
      value: point.value,
      color: DONUT_COLORS[index % DONUT_COLORS.length],
    }));
}

/** Sales KPI cards for the current month, scoped by the server to org, team or self. */
export function useSalesKpiCards({ enabled, scope }: SalesKpiOptions): KpiRailCard[] {
  const { t } = useTranslation('screens');
  const filters = useMonthToDateSalesFilters();
  const query = usePerformanceDashboard({ filters, enabled });
  const summary = query.data?.summary;
  const symbol = query.data?.currency?.symbol || 'R';
  const daily = query.data?.dailySalesPerformance ?? [];
  const methods = query.data?.charts.customerComposition?.data ?? [];

  const { isLoading, isError, refetch } = query;
  return useMemo(() => {
    if (!enabled) return [];
    const common = {
      isLoading,
      isError,
      onRetry: () => void refetch(),
    };
    const scopeHint = t(`dashboardHome.sales.scope.${scope}`);
    const salesSpark = daily.map((row) => row.salesR);
    const dailyTarget = summary && daily.length > 0 && summary.totalTarget > 0 ? summary.totalTarget / daily.length : 0;
    const targetBars: StatCardMiniBar[] = daily.map((row) => ({
      value: row.salesR,
      color: dailyTarget > 0 && row.salesR >= dailyTarget ? PROGRESS_CHART_COLOR : TARGET_CHART_COLOR,
    }));
    const methodTotal = methods.reduce((sum, point) => sum + (Number.isFinite(point.value) ? point.value : 0), 0);
    const topMethod = [...methods].sort((left, right) => right.value - left.value)[0];
    const topShare = topMethod && methodTotal > 0 ? (topMethod.value / methodTotal) * 100 : null;
    const margin =
      summary?.totalGP != null && summary.totalRevenue > 0 ? (summary.totalGP / summary.totalRevenue) * 100 : null;
    const marginGood = margin != null && margin >= GP_GOOD_FROM;

    const cards: KpiRailCard[] = [
      {
        ...common,
        id: 'sales-revenue',
        icon: Banknote,
        tone: 'chart1',
        label: t('dashboardHome.sales.revenue'),
        value: summary ? formatPerformanceMoney(summary.totalRevenue, symbol) : '—',
        hint: scopeHint,
        sparkline: salesSpark,
      },
      {
        ...common,
        id: 'sales-target',
        icon: TrendingUp,
        tone: 'chart3',
        label: t('dashboardHome.sales.target'),
        value: summary ? formatPerformancePercent(summary.performanceRate) : '—',
        progress: summary ? summary.performanceRate / 100 : null,
        progressColor: PROGRESS_CHART_COLOR,
        hint: summary
          ? t('dashboardHome.sales.targetHint', { target: formatPerformanceMoney(summary.totalTarget, symbol) })
          : undefined,
        miniBars: targetBars,
      },
      {
        ...common,
        id: 'sales-payments',
        icon: CreditCard,
        tone: 'chart5',
        label: t('dashboardHome.sales.paymentMethods'),
        value: topMethod?.label || (summary ? formatPerformanceInteger(summary.transactionCount) : '—'),
        hint:
          topShare != null
            ? t('dashboardHome.sales.paymentShare', { share: formatPerformancePercent(topShare) })
            : scopeHint,
        details: summary
          ? [t('dashboardHome.sales.paymentCount', { count: formatPerformanceInteger(summary.transactionCount) })]
          : undefined,
        miniDonut: paymentDonut(methods),
      },
      {
        ...common,
        id: 'sales-aov',
        icon: ShoppingCart,
        tone: 'chart6',
        label: t('dashboardHome.sales.avgOrder'),
        value: summary ? formatPerformanceMoney(summary.averageOrderValue, symbol) : '—',
        hint: t('dashboardHome.sales.avgOrderHint'),
        sparkline: daily.map((row) => row.basketValue),
      },
    ];

    cards.push({
      ...common,
      id: 'sales-gp',
      icon: Percent,
      tone: marginGood ? 'chart3' : 'destructive',
      label: t('dashboardHome.sales.gp'),
      value: summary?.totalGP != null ? formatPerformanceMoney(summary.totalGP, symbol) : '—',
      hint: margin != null ? t('dashboardHome.sales.gpMargin', { margin: formatPerformancePercent(margin) }) : scopeHint,
      badge:
        margin == null
          ? null
          : {
              label: t(marginGood ? 'dashboardHome.sales.gpAbove' : 'dashboardHome.sales.gpBelow'),
              tone: marginGood ? 'good' : 'bad',
            },
      sparkline: daily.map((row) => row.gpR),
    });

    return cards;
  }, [enabled, isLoading, isError, refetch, summary, symbol, daily, methods, scope, t]);
}
