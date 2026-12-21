'use client';

import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { PolicyReportRow, PolicyReportTotals } from '@/api/types/performance-policy';
import { ReportDonutChart } from '@/components/charts/report-donut-chart';
import type { ChartConfig } from '@/components/ui/chart';
import { ReportsChartCard } from './reports-chart-card';
import { ReportsNamedBarChart } from './reports-named-bar-chart';
import { REPORTS_CHART_AMBER, REPORTS_CHART_GREEN, REPORTS_CHART_RED } from '../lib/reports-dashboard-chart-helpers';

interface PolicyChartsProps {
  totals: PolicyReportTotals | undefined;
  rows: readonly PolicyReportRow[];
  /** Branch uid to a display name, used for the comparison bars. */
  branchNames: ReadonlyMap<number, string>;
  isMultiUser: boolean;
}

/** Extra policy charts: standards mix, issue bars, and branch comparison. */
export function PolicyCharts({ totals, rows, branchNames, isMultiUser }: PolicyChartsProps) {
  const { t } = useTranslation('screens');

  const standards = useMemo(() => {
    const slices = [
      { id: 'meets', label: t('chrome.reports.pol.meets'), value: totals?.meetingAllStandards ?? 0, fill: REPORTS_CHART_GREEN },
      { id: 'below', label: t('chrome.reports.pol.below'), value: totals?.belowStandard ?? 0, fill: REPORTS_CHART_RED },
      { id: 'na', label: t('chrome.reports.pol.notMeasurable'), value: totals?.notMeasurable ?? 0, fill: REPORTS_CHART_AMBER },
    ].filter((slice) => slice.value > 0);
    const config: ChartConfig = {};
    for (const slice of slices) config[slice.id] = { label: slice.label, color: slice.fill };
    return { slices, config, total: slices.reduce((sum, slice) => sum + slice.value, 0) };
  }, [totals, t]);

  const issues = useMemo(
    () => [
      { name: t('chrome.reports.pol.flaggedVisits'), value: totals?.flaggedVisits ?? 0 },
      { name: t('chrome.reports.pol.incompleteVisits'), value: totals?.incompleteVisits ?? 0 },
      { name: t('chrome.reports.pol.pendingExceptions'), value: totals?.pendingExceptions ?? 0 },
    ],
    [totals, t]
  );

  const byBranch = useMemo(() => {
    const groups = new Map<number, { name: string; total: number; count: number }>();
    for (const row of rows) {
      if (row.branchUid == null || row.activityPct == null) continue;
      const current = groups.get(row.branchUid) ?? {
        name: branchNames.get(row.branchUid) ?? t('chrome.reports.pol.branchFallback', { id: row.branchUid }),
        total: 0,
        count: 0,
      };
      current.total += row.activityPct;
      current.count += 1;
      groups.set(row.branchUid, current);
    }
    return [...groups.values()]
      .map((group) => ({ name: group.name, value: group.count > 0 ? group.total / group.count : 0 }))
      .sort((left, right) => right.value - left.value)
      .slice(0, 10);
  }, [rows, branchNames, t]);

  if (!totals) return null;

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <ReportsChartCard title={t('chrome.reports.pol.standardsMix')} description={t('chrome.reports.pol.standardsMixHint')}>
        {standards.total > 0 ? (
          <ReportDonutChart
            config={standards.config}
            data={standards.slices}
            centerPrimary={standards.total.toLocaleString()}
            centerSecondary={t('chrome.reports.pol.employees')}
          />
        ) : (
          <p className="py-8 text-center text-sm text-muted-foreground">{t('chrome.common.noData')}</p>
        )}
      </ReportsChartCard>
      <ReportsChartCard title={t('chrome.reports.pol.issues')} description={t('chrome.reports.pol.issuesHint')}>
        <ReportsNamedBarChart data={issues} fill={REPORTS_CHART_RED} />
      </ReportsChartCard>
      {isMultiUser && byBranch.length > 1 ? (
        <ReportsChartCard title={t('chrome.reports.pol.byBranch')} description={t('chrome.reports.pol.byBranchHint')}>
          <ReportsNamedBarChart data={byBranch} fill={REPORTS_CHART_GREEN} yAxisLabel="%" />
        </ReportsChartCard>
      ) : null}
    </div>
  );
}
