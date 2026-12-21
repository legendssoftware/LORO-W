'use client';

import { CalendarRange, Flame } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAttMetrics, useMonthlyAttendance } from '@/api/hooks';
import { dailySeriesFromDays } from '@/components/attendance-streak-calendar';
import type { KpiRailCard } from '@/components/dashboard-kit';

function formatHours(hours: number | undefined): string {
  if (hours == null || !Number.isFinite(hours)) return '—';
  const whole = Math.floor(hours);
  const mins = Math.round((hours - whole) * 60);
  return mins > 0 ? `${whole}h ${mins}m` : `${whole}h`;
}

interface AttendanceKpiOptions {
  enabled: boolean;
  /** Opens the attendance logs; every card is a shortcut to the detail. */
  onOpenLogs?: () => void;
  userRef?: number | string | null;
  year: number;
  month: number;
}

/** Payroll hours and streak for the signed-in staff member, ready for the KPI rail. */
export function useAttendanceKpiCards({
  enabled,
  onOpenLogs,
  userRef,
  year,
  month,
}: AttendanceKpiOptions): KpiRailCard[] {
  const { t } = useTranslation('screens');
  const metrics = useAttMetrics({ enabled, scope: 'dashboard' });
  const monthQuery = useMonthlyAttendance(userRef ?? null, year, month, {
    enabled: enabled && userRef != null,
  });
  const data = metrics.data;
  const series = dailySeriesFromDays(monthQuery.data?.days);
  const common = {
    isLoading: metrics.isLoading,
    isError: metrics.isError,
    onRetry: () => void metrics.refetch(),
    onClick: onOpenLogs,
  };

  return [
    {
      ...common,
      id: 'att-payroll',
      icon: CalendarRange,
      tone: 'primary',
      label: t('dashboardHome.kpi.payroll'),
      value: formatHours(data?.totalHours.payrollHours),
      hint: t('dashboardHome.kpi.payrollHint'),
      details: [
        t('dashboardHome.kpi.weekLine', { hours: formatHours(data?.totalHours.thisWeek) }),
        t('dashboardHome.kpi.monthLine', { hours: formatHours(data?.totalHours.thisMonth) }),
      ],
      sparkline: series.hours,
      ariaLabel: t('dashboardHome.kpi.openLogs', { label: t('dashboardHome.kpi.payroll') }),
    },
    {
      ...common,
      id: 'att-streak',
      icon: Flame,
      tone: 'chart2',
      label: t('dashboardHome.kpi.streak'),
      value: t('dashboardHome.kpi.days', { count: data?.attendanceStreak ?? 0 }),
      hint: t('dashboardHome.kpi.streakHint'),
      sparkline: series.attended,
      ariaLabel: t('dashboardHome.kpi.openLogs', { label: t('dashboardHome.kpi.streak') }),
    },
  ];
}
