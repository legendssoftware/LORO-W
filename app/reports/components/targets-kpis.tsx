'use client';

import { useMemo } from 'react';
import { MapPin, Phone, Trophy, Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { StatCard, StatGrid } from '@/components/dashboard-kit';
import type { ReportsTargetRow, ReportsTargetMetricCell } from '../lib/reports-target-row';

interface TargetsKpisProps {
  rows: readonly ReportsTargetRow[];
  /** People in the filtered cohort (all pages). */
  cohortSize: number;
  isLoading: boolean;
}

function sumCells(rows: readonly ReportsTargetRow[], pick: (row: ReportsTargetRow) => ReportsTargetMetricCell) {
  let current = 0;
  let target = 0;
  for (const row of rows) {
    const cell = pick(row);
    current += cell.current;
    target += cell.target;
  }
  return { current, target, ratio: target > 0 ? current / target : null };
}

/** Headline KPIs for the Targets section, aggregated over the rows on screen. */
export function TargetsKpis({ rows, cohortSize, isLoading }: TargetsKpisProps) {
  const { t } = useTranslation('screens');

  const summary = useMemo(() => {
    const calls = sumCells(rows, (row) => row.calls);
    const visits = sumCells(rows, (row) => row.visits);
    const avgAchievement =
      rows.length > 0 ? rows.reduce((acc, row) => acc + row.achievement, 0) / rows.length : null;
    const onTrack = rows.filter((row) => row.achievement >= 100).length;
    return { calls, visits, avgAchievement, onTrack };
  }, [rows]);

  const shownHint = t('reportsKpis.acrossShown', { count: rows.length });
  const achievementSeries = rows.map((row) => row.achievement);
  const callSeries = rows.map((row) => row.calls.current);
  const visitSeries = rows.map((row) => row.visits.current);

  return (
    <StatGrid className="mb-4">
      <StatCard
        icon={Users}
        tone="primary"
        label={t('reportsKpis.people')}
        value={cohortSize.toLocaleString()}
        hint={t('reportsKpis.onTrack', { count: summary.onTrack })}
        sparkline={achievementSeries}
        isLoading={isLoading}
      />
      <StatCard
        icon={Trophy}
        tone="chart7"
        label={t('reportsKpis.avgAchievement')}
        value={summary.avgAchievement != null ? `${Math.round(summary.avgAchievement)}%` : '—'}
        progress={summary.avgAchievement != null ? summary.avgAchievement / 100 : null}
        hint={shownHint}
        sparkline={achievementSeries}
        isLoading={isLoading}
      />
      <StatCard
        icon={Phone}
        tone="chart5"
        label={t('reportsKpis.calls')}
        value={`${summary.calls.current.toLocaleString()} / ${summary.calls.target.toLocaleString()}`}
        progress={summary.calls.ratio}
        hint={shownHint}
        miniBars={callSeries.map((value) => ({ value }))}
        isLoading={isLoading}
      />
      <StatCard
        icon={MapPin}
        tone="chart4"
        label={t('reportsKpis.visits')}
        value={`${summary.visits.current.toLocaleString()} / ${summary.visits.target.toLocaleString()}`}
        progress={summary.visits.ratio}
        hint={shownHint}
        miniBars={visitSeries.map((value) => ({ value }))}
        isLoading={isLoading}
      />
    </StatGrid>
  );
}
