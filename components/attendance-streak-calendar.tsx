'use client';

import { useState, useMemo, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { CheckIcon, XIcon } from '@/lib/icons';
import { CalendarCheck, CalendarDays, CalendarOff, CalendarX, Clock, Hourglass } from 'lucide-react';
import type { KpiRailCard } from '@/components/dashboard-kit';
import { StatCard } from '@/components/dashboard-kit';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { useMonthlyAttendance } from '@/api/hooks';
import type { MonthlyAttendanceDay } from '@/api/types';
import {
  EXPECTED_HOURS_PER_DAY,
  workingDaysInMonth,
} from '@/app/staff/lib/staff-report-constants';
import { formatMinutesToDuration, parseDurationToMinutes } from '@/lib/duration';
import { cn } from '@/lib/utils';

/** i18n keys (`screens` namespace), Monday first. */
const DAY_LABEL_KEYS = [
  'dashboard.attendance.days.mon',
  'dashboard.attendance.days.tue',
  'dashboard.attendance.days.wed',
  'dashboard.attendance.days.thu',
  'dashboard.attendance.days.fri',
  'dashboard.attendance.days.sat',
  'dashboard.attendance.days.sun',
] as const;

/** Column index when week starts Monday (0=Mon, 6=Sun). Server dayOfWeek: 0=Sun, 1=Mon, ... */
function colIndex(dayOfWeek: number): number {
  return (dayOfWeek + 6) % 7;
}

/** Monday–Friday. Server dayOfWeek: 0=Sun … 6=Sat. */
function isWeekday(dayOfWeek: number): boolean {
  return dayOfWeek >= 1 && dayOfWeek <= 5;
}

interface MonthHoursSummary {
  workedMinutes: number;
  attended: number;
  missed: number;
  remainingMinutes: number;
}

interface PayrollWindow {
  start: string;
  end: string;
  startYear: number;
  startMonth: number;
  endYear: number;
  endMonth: number;
}

function dateKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

/**
 * Payroll cycle used across the app: the 26th through the 25th.
 * On or before the 25th the window is last month’s 26th to this month’s 25th.
 */
function payrollWindow(reference: Date): PayrollWindow {
  const year = reference.getFullYear();
  const monthIndex = reference.getMonth();
  const day = reference.getDate();
  const start = day <= 25 ? new Date(year, monthIndex - 1, 26) : new Date(year, monthIndex, 26);
  const end = day <= 25 ? new Date(year, monthIndex, 25) : new Date(year, monthIndex + 1, 25);
  return {
    start: dateKey(start),
    end: dateKey(end),
    startYear: start.getFullYear(),
    startMonth: start.getMonth() + 1,
    endYear: end.getFullYear(),
    endMonth: end.getMonth() + 1,
  };
}

function payrollWindowForSelection(year: number, month: number, now: Date): PayrollWindow {
  const isCurrentMonth = now.getFullYear() === year && now.getMonth() + 1 === month;
  const reference = isCurrentMonth ? now : new Date(year, month, 0);
  return payrollWindow(reference);
}

/** Shift minutes inside the payroll window. Days outside the window are ignored. */
function payrollWorkedMinutes(window: PayrollWindow, batches: MonthlyAttendanceDay[][]): number {
  const seen = new Set<string>();
  let minutes = 0;
  for (const days of batches) {
    for (const day of days) {
      if (day.date < window.start || day.date > window.end || seen.has(day.date)) continue;
      seen.add(day.date);
      if (day.status !== 'attended') continue;
      minutes += parseDurationToMinutes(day.attendanceRecord?.duration);
    }
  }
  return minutes;
}

/**
 * Hours and day counts for the selected calendar month.
 * Missed counts weekdays only so it matches the orange cells.
 * Remaining is the shortfall against weekday hours (8h × Mon–Fri).
 */
function summarizeMonth(
  days: MonthlyAttendanceDay[],
  year: number,
  month: number
): MonthHoursSummary {
  let workedMinutes = 0;
  let attended = 0;
  let missed = 0;

  for (const day of days) {
    if (day.status === 'attended') {
      attended += 1;
      workedMinutes += parseDurationToMinutes(day.attendanceRecord?.duration);
      continue;
    }
    if (day.status === 'missed' && isWeekday(day.dayOfWeek)) {
      missed += 1;
    }
  }

  const expectedMinutes = workingDaysInMonth(year, month) * EXPECTED_HOURS_PER_DAY * 60;
  const remainingMinutes = Math.max(0, expectedMinutes - workedMinutes);

  return { workedMinutes, attended, missed, remainingMinutes };
}

export interface AttendanceDaySeries {
  hours: number[];
  attended: number[];
  missed: number[];
  remaining: number[];
}

const EMPTY_SERIES: AttendanceDaySeries = { hours: [], attended: [], missed: [], remaining: [] };

/** Daily hours and day flags from the monthly calendar, oldest day first. */
export function dailySeriesFromDays(days: MonthlyAttendanceDay[] | undefined): AttendanceDaySeries {
  const sorted = [...(days ?? [])].sort((left, right) => left.date.localeCompare(right.date));
  return {
    hours: sorted.map((day) =>
      day.status === 'attended' ? parseDurationToMinutes(day.attendanceRecord?.duration) / 60 : 0
    ),
    attended: sorted.map((day) => (day.status === 'attended' ? 1 : 0)),
    missed: sorted.map((day) => (day.status === 'missed' && isWeekday(day.dayOfWeek) ? 1 : 0)),
    remaining: sorted.map((day) => {
      if (!isWeekday(day.dayOfWeek)) return 0;
      const worked =
        day.status === 'attended' ? parseDurationToMinutes(day.attendanceRecord?.duration) : 0;
      return Math.max(0, EXPECTED_HOURS_PER_DAY * 60 - worked) / 60;
    }),
  };
}

/** Month highlight cards as data, so the dashboard can place them in the KPI rail. Payroll hours live on their own card. */
export function buildMonthHighlightCards(
  t: (key: string) => string,
  summary: MonthHoursSummary | null,
  _payrollMinutes: number | null,
  state: { isLoading: boolean; isError: boolean },
  series: AttendanceDaySeries = EMPTY_SERIES
): KpiRailCard[] {
  const workedRatio =
    summary && summary.workedMinutes + summary.remainingMinutes > 0
      ? summary.workedMinutes / (summary.workedMinutes + summary.remainingMinutes)
      : null;
  const common = { isLoading: state.isLoading, isError: state.isError };

  return [
    {
      ...common,
      id: 'month-attended',
      icon: CalendarCheck,
      tone: 'chart4',
      label: t('dashboard.attendance.attended'),
      value: summary ? String(summary.attended) : '—',
      hint: t('dashboard.attendance.attendedHint'),
      sparkline: series.attended,
    },
    {
      ...common,
      id: 'month-missed',
      icon: CalendarX,
      tone: 'destructive',
      label: t('dashboard.attendance.missed'),
      value: summary ? String(summary.missed) : '—',
      hint: t('dashboard.attendance.missedHint'),
      sparkline: series.missed,
    },
    {
      ...common,
      id: 'month-remaining',
      icon: Hourglass,
      tone: 'muted',
      label: t('dashboard.attendance.remaining'),
      value: summary ? formatMinutesToDuration(summary.remainingMinutes) : '—',
      progress: workedRatio,
      hint: t('dashboard.attendance.remainingHint'),
      miniBars: series.remaining.map((value) => ({ value })),
    },
  ];
}

function MonthHoursHighlightCards({
  summary,
  payrollMinutes,
}: {
  summary: MonthHoursSummary;
  payrollMinutes: number | null;
}) {
  const { t } = useTranslation('screens');
  const cards = buildMonthHighlightCards(t, summary, payrollMinutes, { isLoading: false, isError: false });

  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
      {cards.map(({ id, ...card }) => (
        <StatCard key={id} {...card} />
      ))}
    </div>
  );
}

function MonthHoursHighlightSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
      {Array.from({ length: 3 }).map((_, i) => (
        <Skeleton key={i} className="h-32 rounded border border-border" />
      ))}
    </div>
  );
}

export interface AttendanceMonthHighlightsProps {
  userRef?: number | string | null;
  year: number;
  month: number;
}

/** Month summary and payroll-window minutes for the selected calendar month. */
function useMonthHighlightData({ userRef, year, month }: AttendanceMonthHighlightsProps) {
  const query = useMonthlyAttendance(userRef ?? null, year, month, {
    enabled: userRef != null,
  });
  const payroll = useMemo(
    () => payrollWindowForSelection(year, month, new Date()),
    [year, month]
  );
  const payrollStartQuery = useMonthlyAttendance(userRef ?? null, payroll.startYear, payroll.startMonth, {
    enabled: userRef != null,
  });
  const payrollSpansTwoMonths =
    payroll.endYear !== payroll.startYear || payroll.endMonth !== payroll.startMonth;
  const payrollEndQuery = useMonthlyAttendance(userRef ?? null, payroll.endYear, payroll.endMonth, {
    enabled: userRef != null && payrollSpansTwoMonths,
  });
  const { data, isLoading, isError } = query;
  const summary = useMemo(() => {
    if (!data?.days?.length) return null;
    return summarizeMonth(data.days, Number(data.year), Number(data.month));
  }, [data]);
  const payrollReady =
    payrollStartQuery.data != null && (!payrollSpansTwoMonths || payrollEndQuery.data != null);
  const payrollMinutes = useMemo(() => {
    if (!payrollReady) return null;
    return payrollWorkedMinutes(payroll, [
      payrollStartQuery.data?.days ?? [],
      payrollSpansTwoMonths ? payrollEndQuery.data?.days ?? [] : [],
    ]);
  }, [payrollReady, payroll, payrollStartQuery.data?.days, payrollSpansTwoMonths, payrollEndQuery.data?.days]);

  return {
    summary,
    payrollMinutes,
    series: dailySeriesFromDays(data?.days),
    isLoading: userRef != null && isLoading && data == null,
    isError,
    hasUser: userRef != null,
  };
}

/** Month highlight cards for the KPI rail. Empty when there is no user or no data yet. */
export function useMonthHighlightCards({ userRef, year, month }: AttendanceMonthHighlightsProps): KpiRailCard[] {
  const { t } = useTranslation('screens');
  const { summary, payrollMinutes, series, isLoading, isError, hasUser } = useMonthHighlightData({
    userRef,
    year,
    month,
  });
  return useMemo(() => {
    if (!hasUser) return [];
    if (!isLoading && !isError && !summary) return [];
    return buildMonthHighlightCards(t, summary, payrollMinutes, { isLoading, isError }, series);
  }, [hasUser, isLoading, isError, summary, payrollMinutes, series, t]);
}

/** Four highlight cards for the month selected in the attendance calendar. */
export function AttendanceMonthHighlights({ userRef, year, month }: AttendanceMonthHighlightsProps) {
  const { summary, payrollMinutes, isLoading } = useMonthHighlightData({ userRef, year, month });

  if (userRef == null) return null;
  if (isLoading) return <MonthHoursHighlightSkeleton />;
  if (!summary) return null;
  return <MonthHoursHighlightCards summary={summary} payrollMinutes={payrollMinutes} />;
}

export interface AttendanceStreakCalendarProps {
  /** User ref (numeric uid or Clerk user id) — server resolves both */
  userRef?: number | string | null;
  /** Optional content rendered in the header row to the right of the month selector (e.g. Logs button). */
  headerTrailing?: React.ReactNode;
  year: number;
  month: number;
  onPeriodChange: (year: number, month: number) => void;
}

export function AttendanceStreakCalendar({
  userRef,
  headerTrailing,
  year,
  month,
  onPeriodChange,
}: AttendanceStreakCalendarProps) {
  const { t, i18n } = useTranslation('screens');
  const [calendarNow, setCalendarNow] = useState(() => new Date());
  const didSyncClientDate = useRef(false);

  useEffect(() => {
    if (didSyncClientDate.current) return;
    didSyncClientDate.current = true;
    setCalendarNow(new Date());
  }, []);

  const now = calendarNow;

  const query = useMonthlyAttendance(userRef ?? null, year, month, {
    enabled: userRef != null,
  });
  const { data, isLoading, isError } = query;

  const monthOptions = useMemo(() => {
    const opts: { label: string; year: number; month: number }[] = [];
    for (let i = -2; i <= 0; i++) {
      const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
      opts.push({
        label: d.toLocaleString(i18n.language, { month: 'long', year: 'numeric' }),
        year: d.getFullYear(),
        month: d.getMonth() + 1,
      });
    }
    return opts.reverse();
  }, [now.getTime(), i18n.language]);

  const valueKey = `${year}-${month}`;

  const waitingForDays = isLoading && data == null;

  if (userRef == null) return null;

  const getDayBg = (day: MonthlyAttendanceDay) => {
    if (day.status === 'attended') return 'bg-emerald-500';
    if (day.status === 'missed') {
      const isWeekend = day.dayOfWeek === 0 || day.dayOfWeek === 6;
      return isWeekend ? 'bg-gray-300' : 'bg-orange-500';
    }
    return 'bg-gray-200';
  };

  const getDayIcon = (day: MonthlyAttendanceDay) => {
    if (day.status === 'attended') {
      return (
        <CheckIcon
          className="hidden size-3.5 shrink-0 text-white md:block"
          aria-hidden
        />
      );
    }
    if (day.status === 'missed') {
      return (
        <XIcon
          className="hidden size-3.5 shrink-0 text-red-600 md:block"
          aria-hidden
        />
      );
    }
    if (day.status === 'future') {
      return (
        <Clock
          className="hidden size-3.5 shrink-0 text-neutral-800 md:block"
          aria-hidden
        />
      );
    }
    const _unhandled: never = day.status;
    return _unhandled;
  };

  return (
    <div
      className="rounded border border-border bg-card p-4"
      data-tour="attendance-section"
    >
      <div className="mb-4 flex flex-col gap-3">
            <h2 className="text-base font-semibold text-foreground">{t('dashboard.attendance.title')}</h2>
            <div className="flex w-full items-stretch gap-2">
              <div
                className={cn(
                  'min-w-0 md:w-[140px] md:flex-none md:shrink-0',
                  headerTrailing != null ? 'flex-1 basis-0' : 'flex-1'
                )}
                data-tour="attendance-month-selector"
              >
                <Select
                  value={valueKey}
                  onValueChange={(v) => {
                    const [y, m] = v.split('-').map(Number);
                    onPeriodChange(y, m);
                  }}
                >
                  <SelectTrigger className="h-9 w-full gap-2 rounded border border-border bg-background">
                    <CalendarDays className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                    <SelectValue placeholder={t('dashboard.attendance.month')} />
                  </SelectTrigger>
                  <SelectContent>
                    {monthOptions.map((opt) => {
                      const k = `${opt.year}-${opt.month}`;
                      return (
                        <SelectItem key={k} value={k}>
                          <span className="flex items-center gap-2">
                            <CalendarDays className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                            {opt.label}
                          </span>
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>
              {headerTrailing != null ? (
                <div className="min-w-0 flex-1 basis-0 md:w-auto md:flex-none md:shrink-0 [&_button]:w-full md:[&_button]:w-auto">
                  {headerTrailing}
                </div>
              ) : null}
            </div>
          </div>
      {waitingForDays ? (
        <>
          <div className="mx-auto w-full max-w-md">
            <div className="grid grid-cols-7 gap-1 text-center">
              {Array.from({ length: 7 }).map((_, i) => (
                <Skeleton key={i} className="mx-auto h-3 w-8 rounded-md" />
              ))}
            </div>
            <div className="mt-1 grid grid-cols-7 gap-1">
              {Array.from({ length: 35 }).map((_, i) => (
                <Skeleton key={i} className="aspect-square rounded-full" />
              ))}
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-4 border-t border-border pt-4">
              {[1, 2, 3].map((i) => (
                <span key={i} className="flex items-center gap-1.5">
                  <Skeleton className="size-4 shrink-0 rounded-full" />
                  <Skeleton className="h-3 w-14 rounded-md" />
                </span>
              ))}
            </div>
          </div>
        </>
      ) : (
        <>
          {isError || !data?.days?.length ? (
            <div className="flex min-h-[200px] items-center justify-center py-8">
              <p className="text-sm text-muted-foreground">{t('dashboard.attendance.noData')}</p>
            </div>
          ) : (
            <div className="mx-auto w-full max-w-md" data-tour="monthly-attendance-list">
              <div className="grid grid-cols-7 gap-1 text-center">
                {DAY_LABEL_KEYS.map((labelKey) => (
                  <div
                    key={labelKey}
                    className="text-xs font-medium text-muted-foreground"
                  >
                    {t(labelKey)}
                  </div>
                ))}
                {(() => {
                  const firstDay = data.days[0];
                  const leadingEmpty = firstDay
                    ? colIndex(firstDay.dayOfWeek)
                    : 0;
                  const cells: React.ReactNode[] = [];
                  for (let i = 0; i < leadingEmpty; i++) {
                    cells.push(<div key={`empty-${i}`} className="aspect-square" />);
                  }
                  data.days.forEach((day) => {
                    cells.push(
                      <div
                        key={day.date}
                        className={cn(
                          'flex aspect-square flex-col items-center justify-center gap-0 rounded-full',
                          getDayBg(day),
                          day.status === 'future' && 'opacity-50'
                        )}
                      >
                        <span
                          className={cn(
                            'text-base font-bold leading-none drop-shadow-sm md:text-lg',
                            day.status === 'future' ? 'text-black' : 'text-white'
                          )}
                        >
                          {day.dayNumber}
                        </span>
                        {getDayIcon(day)}
                      </div>
                    );
                  });
                  return cells;
                })()}
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-4 border-t border-border pt-4 text-xs text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <span className="size-4 rounded-full bg-emerald-500" />
                  {t('dashboard.attendance.attended')}
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="size-4 rounded-full bg-orange-500" />
                  {t('dashboard.attendance.missed')}
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="size-4 rounded-full bg-gray-200" />
                  {t('dashboard.attendance.future')}
                </span>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
