'use client';

import { useId, useMemo, useState } from 'react';
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from 'recharts';
import { useTranslation } from 'react-i18next';
import { usePerformanceDashboard } from '@/api/hooks/use-performance-dashboard';
import type { DailySalesRow, PerformanceFilters } from '@/api/types/reports-performance';
import {
  PerformanceAreaChartCard,
  PerformanceBarChartCard,
  PerformancePieChartCard,
} from '@/app/performance/components/performance-charts';
import { PerformanceStoreYtdChart } from '@/app/performance/components/performance-store-ytd-chart';
import { mapSalespersonChartNames } from '@/app/performance/lib/salesperson-names';
import { getPerformanceDatePresets, type PerformanceDatePresetId } from '@/app/performance/lib/dates';
import { ReportsChartCard } from '@/app/reports/components/reports-chart-card';
import { ReportsNamedBarChart } from '@/app/reports/components/reports-named-bar-chart';
import {
  formatReportChartValue,
  REPORTS_CHART_MARGIN,
  reportsYAxisWidth,
} from '@/app/reports/lib/reports-chart-format';
import { Button } from '@/components/ui/button';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart';
import type { ReportsDataScope } from '@/lib/access';
import { cn } from '@/lib/utils';
import { DashboardDailySalesChart } from './dashboard-daily-sales-chart';

const PRESET_IDS: readonly PerformanceDatePresetId[] = ['thisMonth', 'last30', 'ytd'];
const GP_GREEN = 'hsl(142 76% 36%)';
const GP_RED = 'hsl(0 72% 51%)';

function shortDate(ymd: string): string {
  const [, month, day] = ymd.split('-').map(Number);
  if (!month || !day) return ymd;
  return new Date(2000, month - 1, day).toLocaleDateString('en-ZA', { day: 'numeric', month: 'short' });
}

function GpTrendChart({ rows }: { rows: DailySalesRow[] }) {
  const { t } = useTranslation('screens');
  const gradientId = useId().replace(/:/g, '');
  const data = rows.map((row) => ({
    name: shortDate(row.date),
    gp: row.gpR,
    color: row.gpPercentage >= 15 ? GP_GREEN : GP_RED,
  }));
  const config: ChartConfig = {
    gp: { label: t('dashboardHome.trends.gp'), color: GP_GREEN },
  };
  return (
    <ReportsChartCard title={t('dashboardHome.trends.gpTrend')} description={t('dashboardHome.trends.gpTrendHint')}>
      {data.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">{t('chrome.common.noData')}</p>
      ) : (
        <ChartContainer config={config} className="aspect-auto h-[260px] w-full">
          <LineChart data={data} margin={REPORTS_CHART_MARGIN}>
            <defs>
              <linearGradient id={`gpTrend-${gradientId}`} x1="0" y1="0" x2="1" y2="0">
                {data.map((point, index) => (
                  <stop
                    key={`${point.name}-${index}`}
                    offset={`${(index / Math.max(1, data.length - 1)) * 100}%`}
                    stopColor={point.color}
                  />
                ))}
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="name" tickLine={false} axisLine={false} tickMargin={8} tick={{ fontSize: 11 }} minTickGap={16} />
            <YAxis
              tickLine={false}
              axisLine={false}
              width={reportsYAxisWidth('money')}
              tick={{ fontSize: 11 }}
              tickFormatter={(value: number) => formatReportChartValue(value, 'money') || '0'}
            />
            <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
            <Line dataKey="gp" type="monotone" stroke={`url(#gpTrend-${gradientId})`} strokeWidth={2} dot={false} />
          </LineChart>
        </ChartContainer>
      )}
    </ReportsChartCard>
  );
}

interface DashboardSalesTrendsProps {
  scope: ReportsDataScope;
}

/**
 * Sales trend charts for the dashboard. The server scopes the data: org viewers see
 * branch, rep and store breakdowns, team viewers see their reps, self viewers see only themselves.
 */
export function DashboardSalesTrends({ scope }: DashboardSalesTrendsProps) {
  const { t } = useTranslation('screens');
  const [presetId, setPresetId] = useState<PerformanceDatePresetId>('thisMonth');
  const filters = useMemo<PerformanceFilters>(() => {
    const preset = getPerformanceDatePresets().find((p) => p.id === presetId);
    return preset ? { dateRange: { startDate: preset.startDate, endDate: preset.endDate } } : {};
  }, [presetId]);

  const query = usePerformanceDashboard({ filters, enabled: true });
  const data = query.data;
  const charts = data?.charts;
  const currency = data?.currency?.symbol || 'R';
  const isMultiUser = scope !== 'self';

  const dailyTarget = useMemo(() => {
    const target = data?.summary.totalTarget ?? 0;
    const days = data?.dailySalesPerformance.length ?? 0;
    return target > 0 && days > 0 ? target / days : null;
  }, [data?.summary.totalTarget, data?.dailySalesPerformance.length]);

  const salespersonBars = useMemo(
    () => mapSalespersonChartNames(charts?.salesBySalesperson?.data, data?.masterData),
    [charts?.salesBySalesperson?.data, data?.masterData]
  );

  const masterData = data?.masterData;
  const salesPerStore = data?.salesPerStore;
  const ytdMasterData = useMemo(() => {
    if (masterData) return masterData;
    if (!salesPerStore?.length) return undefined;
    return {
      branches: salesPerStore.map((store) => ({ id: store.storeId, name: store.storeName })),
      products: [],
      salespeople: [],
      paymentMethods: [],
    };
  }, [masterData, salesPerStore]);

  return (
    <div className="space-y-4" data-tour="dashboard-sales-trends">
      <div className="flex flex-wrap gap-2" role="group" aria-label={t('dashboardHome.trends.period')}>
        {PRESET_IDS.map((id) => (
          <Button
            key={id}
            type="button"
            size="sm"
            variant={id === presetId ? 'default' : 'outline'}
            aria-pressed={id === presetId}
            className={cn('h-8')}
            onClick={() => setPresetId(id)}
          >
            {t(`dashboardHome.trends.presets.${id}`)}
          </Button>
        ))}
      </div>

      <DashboardDailySalesChart
        rows={data?.dailySalesPerformance ?? []}
        dailyTarget={dailyTarget}
        currency={currency}
        isLoading={query.isLoading}
        isError={query.isError}
        onRetry={() => void query.refetch()}
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <GpTrendChart rows={data?.dailySalesPerformance ?? []} />
        {charts?.customerComposition?.data?.length ? (
          <PerformancePieChartCard
            title={t('dashboardHome.trends.paymentMethods')}
            description={t('dashboardHome.trends.paymentMethodsHint')}
            data={charts.customerComposition.data}
            currency={currency}
          />
        ) : null}
        {charts?.hourlySales?.data?.length ? (
          <PerformanceAreaChartCard
            title={t('dashboardHome.trends.hourly')}
            description={t('dashboardHome.trends.hourlyHint')}
            data={charts.hourlySales.data}
            isLoading={query.isLoading}
            isError={query.isError}
            onRetry={() => void query.refetch()}
          />
        ) : null}
        {charts?.salesByCategory?.data?.length ? (
          <PerformancePieChartCard
            title={t('dashboardHome.trends.byCategory')}
            description={t('dashboardHome.trends.byCategoryHint')}
            data={charts.salesByCategory.data}
            currency={currency}
          />
        ) : null}
        {charts?.topProducts?.data?.length ? (
          <PerformanceBarChartCard
            title={t('dashboardHome.trends.topProducts')}
            description={t('dashboardHome.trends.topProductsHint')}
            data={charts.topProducts.data}
          />
        ) : null}
        {isMultiUser && charts?.branchPerformance?.data?.length ? (
          <PerformanceBarChartCard
            title={t('dashboardHome.trends.byBranch')}
            description={t('dashboardHome.trends.byBranchHint')}
            data={charts.branchPerformance.data}
            fill="var(--chart-5)"
          />
        ) : null}
        {isMultiUser && salespersonBars.length ? (
          <PerformanceBarChartCard
            title={t('dashboardHome.trends.byRep')}
            description={t('dashboardHome.trends.byRepHint')}
            data={salespersonBars}
            fill="var(--chart-3)"
          />
        ) : null}
        {scope === 'org' && salesPerStore?.length ? (
          <ReportsChartCard title={t('dashboardHome.trends.storeGp')} description={t('dashboardHome.trends.storeGpHint')}>
            <ReportsNamedBarChart
              data={salesPerStore.map((store) => ({
                name: store.storeName,
                value: store.grossProfitPercentage,
              }))}
              yAxisLabel="GP %"
              seriesLabel="GP %"
              fill="var(--chart-3)"
            />
          </ReportsChartCard>
        ) : null}
      </div>

      {scope === 'org' ? <PerformanceStoreYtdChart filters={filters} masterData={ytdMasterData} /> : null}
    </div>
  );
}
