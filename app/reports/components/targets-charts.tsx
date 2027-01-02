'use client';

import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { ReportsChartCard } from './reports-chart-card';
import { ReportsGroupedBarChart } from './reports-grouped-bar-chart';
import { ReportsNamedBarChart } from './reports-named-bar-chart';
import { PROGRESS_CHART_COLOR, TARGET_CHART_COLOR } from '@/lib/target-progress-colors';
import { REPORTS_CHART_GREEN } from '../lib/reports-dashboard-chart-helpers';
import type { ReportsTargetRow } from '../lib/reports-target-row';

interface TargetsChartsProps {
  rows: readonly ReportsTargetRow[];
  isLoading: boolean;
}

function shortName(name: string): string {
  return name.length > 16 ? `${name.slice(0, 15)}…` : name;
}

/** Achievement, sales, calls and visits charts for the filtered target rows. */
export function TargetsCharts({ rows, isLoading }: TargetsChartsProps) {
  const { t } = useTranslation('screens');

  const histogram = useMemo(() => {
    const buckets = [
      { name: t('reportsKpis.bucketLow'), value: 0 },
      { name: t('reportsKpis.bucketMid'), value: 0 },
      { name: t('reportsKpis.bucketHigh'), value: 0 },
      { name: t('reportsKpis.bucketMet'), value: 0 },
    ];
    for (const row of rows) {
      if (row.achievement < 50) buckets[0]!.value += 1;
      else if (row.achievement < 80) buckets[1]!.value += 1;
      else if (row.achievement < 100) buckets[2]!.value += 1;
      else buckets[3]!.value += 1;
    }
    return buckets;
  }, [rows, t]);

  const topSales = useMemo(
    () =>
      [...rows]
        .sort((left, right) => right.sales.current - left.sales.current)
        .slice(0, 8)
        .map((row) => ({
          name: shortName(row.name),
          current: row.sales.current,
          target: row.sales.target,
        })),
    [rows]
  );

  const activity = useMemo(
    () =>
      [...rows]
        .sort((left, right) => right.achievement - left.achievement)
        .slice(0, 8)
        .map((row) => ({
          name: shortName(row.name),
          calls: row.calls.current,
          callsTarget: row.calls.target,
          visits: row.visits.current,
          visitsTarget: row.visits.target,
        })),
    [rows]
  );

  if (isLoading) return null;

  return (
    <div className="mb-4 grid gap-4 lg:grid-cols-2">
      <ReportsChartCard title={t('reportsKpis.achievementSpread')} description={t('reportsKpis.achievementSpreadHint')}>
        <ReportsNamedBarChart data={histogram} fill={REPORTS_CHART_GREEN} yAxisLabel={t('reportsKpis.people')} />
      </ReportsChartCard>
      <ReportsChartCard title={t('reportsKpis.salesVsTarget')} description={t('reportsKpis.salesVsTargetHint')}>
        <ReportsGroupedBarChart
          data={topSales}
          categoryKey="name"
          valueKind="money"
          series={[
            { key: 'current', label: t('reportsKpis.current'), color: PROGRESS_CHART_COLOR },
            { key: 'target', label: t('reportsKpis.target'), color: TARGET_CHART_COLOR },
          ]}
        />
      </ReportsChartCard>
      <ReportsChartCard title={t('reportsKpis.callsVsTarget')} description={t('reportsKpis.callsVsTargetHint')}>
        <ReportsGroupedBarChart
          data={activity}
          categoryKey="name"
          series={[
            { key: 'calls', label: t('reportsKpis.calls'), color: PROGRESS_CHART_COLOR },
            { key: 'callsTarget', label: t('reportsKpis.target'), color: TARGET_CHART_COLOR },
          ]}
        />
      </ReportsChartCard>
      <ReportsChartCard title={t('reportsKpis.visitsVsTarget')} description={t('reportsKpis.visitsVsTargetHint')}>
        <ReportsGroupedBarChart
          data={activity}
          categoryKey="name"
          series={[
            { key: 'visits', label: t('reportsKpis.visits'), color: PROGRESS_CHART_COLOR },
            { key: 'visitsTarget', label: t('reportsKpis.target'), color: TARGET_CHART_COLOR },
          ]}
        />
      </ReportsChartCard>
    </div>
  );
}
