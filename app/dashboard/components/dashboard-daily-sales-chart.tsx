'use client';

import { useId } from 'react';
import { Area, CartesianGrid, ComposedChart, Line, XAxis, YAxis } from 'recharts';
import { useTranslation } from 'react-i18next';
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  type ChartConfig,
} from '@/components/ui/chart';
import { ReportsChartCard } from '@/app/reports/components/reports-chart-card';
import {
  formatReportChartValue,
  REPORTS_CHART_MARGIN,
  reportsYAxisWidth,
} from '@/app/reports/lib/reports-chart-format';
import type { DailySalesRow } from '@/api/types/reports-performance';
import { formatPerformanceMoney, formatPerformancePercent } from '@/app/performance/lib/format';

const GP_GREEN = 'hsl(142 76% 36%)';
const GP_RED = 'hsl(0 72% 51%)';
const GP_THRESHOLD = 15;

interface DashboardDailySalesChartProps {
  rows: DailySalesRow[];
  /** Flat daily target drawn as a dashed line; hidden when null or 0. */
  dailyTarget: number | null;
  currency?: string;
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
}

function shortDate(ymd: string): string {
  const [, month, day] = ymd.split('-').map(Number);
  if (!month || !day) return ymd;
  return new Date(2000, month - 1, day).toLocaleDateString('en-ZA', { day: 'numeric', month: 'short' });
}

/** Keeps the previous point on the new colour so the sales line does not break when GP crosses 15%. */
function salesSeries(rows: DailySalesRow[]): Array<{ salesHigh: number | null; salesLow: number | null }> {
  return rows.map((row, index) => {
    const high = row.gpPercentage >= GP_THRESHOLD;
    const prev = index > 0 ? rows[index - 1] : null;
    const prevHigh = prev != null && prev.gpPercentage >= GP_THRESHOLD;
    const bridge = prev != null && high !== prevHigh;
    return {
      salesHigh: high || bridge ? row.salesR : null,
      salesLow: !high || bridge ? row.salesR : null,
    };
  });
}

/** Daily sales and gross profit for the selected period, with the daily target as a reference line. */
export function DashboardDailySalesChart({
  rows,
  dailyTarget,
  currency = 'R',
  isLoading,
  isError,
  onRetry,
}: DashboardDailySalesChartProps) {
  const { t } = useTranslation('screens');
  const gradientId = useId().replace(/:/g, '');
  const showTarget = dailyTarget != null && dailyTarget > 0;
  const series = salesSeries(rows);
  const data = rows.map((row, index) => ({
    name: shortDate(row.date),
    sales: row.salesR,
    gp: row.gpR,
    gpPct: row.gpPercentage,
    salesHigh: series[index]?.salesHigh ?? null,
    salesLow: series[index]?.salesLow ?? null,
    ...(showTarget ? { target: dailyTarget } : {}),
  }));
  const config: ChartConfig = {
    sales: { label: t('dashboardHome.trends.sales'), color: 'var(--chart-1)' },
    salesHigh: { label: t('dashboardHome.trends.sales'), color: GP_GREEN },
    salesLow: { label: t('dashboardHome.trends.sales'), color: GP_RED },
    gp: { label: t('dashboardHome.trends.gp'), color: 'var(--chart-4)' },
    target: { label: t('dashboardHome.trends.dailyTarget'), color: 'var(--chart-2)' },
  };

  return (
    <ReportsChartCard
      title={t('dashboardHome.trends.dailyTitle')}
      description={t('dashboardHome.trends.dailyHint')}
      isLoading={isLoading}
      isError={isError}
      onRetry={onRetry}
    >
      {data.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">{t('chrome.common.noData')}</p>
      ) : (
        <ChartContainer config={config} className="aspect-auto h-[260px] w-full">
          <ComposedChart data={data} margin={REPORTS_CHART_MARGIN}>
            <defs>
              <linearGradient id={`dailySales-${gradientId}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--chart-1)" stopOpacity={0.6} />
                <stop offset="95%" stopColor="var(--chart-1)" stopOpacity={0.05} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="name" tickLine={false} axisLine={false} tickMargin={8} tick={{ fontSize: 11 }} minTickGap={16} />
            <YAxis
              tickLine={false}
              axisLine={false}
              width={reportsYAxisWidth('money')}
              tick={{ fontSize: 11 }}
              tickFormatter={(v: number) => formatReportChartValue(v, 'money') || '0'}
            />
            <ChartTooltip
              cursor={false}
              content={({ active, payload, label }) => {
                if (!active || !payload?.length) return null;
                const point = payload[0]?.payload as {
                  sales: number;
                  gp: number;
                  gpPct: number;
                  target?: number;
                };
                return (
                  <div className="grid min-w-40 gap-1 rounded-md border border-border bg-background px-2.5 py-1.5 text-xs shadow-md">
                    <p className="font-medium">{label}</p>
                    <p className="text-muted-foreground">
                      {t('dashboardHome.trends.sales')}: {formatPerformanceMoney(point.sales, currency)}
                    </p>
                    <p className="text-muted-foreground">
                      {t('dashboardHome.trends.gp')}: {formatPerformanceMoney(point.gp, currency)} ·{' '}
                      {formatPerformancePercent(point.gpPct)}
                    </p>
                    {point.target != null ? (
                      <p className="text-muted-foreground">
                        {t('dashboardHome.trends.dailyTarget')}: {formatPerformanceMoney(point.target, currency)}
                      </p>
                    ) : null}
                  </div>
                );
              }}
            />
            <ChartLegend content={<ChartLegendContent />} />
            <Area dataKey="sales" type="monotone" fill={`url(#dailySales-${gradientId})`} stroke="transparent" legendType="none" />
            <Line dataKey="salesHigh" type="monotone" stroke={GP_GREEN} strokeWidth={2} dot={false} connectNulls={false} legendType="none" />
            <Line dataKey="salesLow" type="monotone" stroke={GP_RED} strokeWidth={2} dot={false} connectNulls={false} legendType="none" />
            <Line dataKey="gp" type="monotone" stroke="var(--chart-4)" strokeWidth={2} dot={false} />
            {showTarget ? (
              <Line dataKey="target" type="linear" stroke="var(--chart-2)" strokeDasharray="4 4" dot={false} />
            ) : null}
          </ComposedChart>
        </ChartContainer>
      )}
    </ReportsChartCard>
  );
}
