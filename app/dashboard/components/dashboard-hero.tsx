'use client';

import type { ReactNode } from 'react';
import { CalendarClock, Coffee, LogIn, LogOut, PlayCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { AttStatusResponse } from '@/api/types/attendance';
import { DashboardNextAction } from '@/components/dashboard-next-action';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { formatAttendanceClockTime } from '@/lib/attendance-time';
import { cn } from '@/lib/utils';

export type ShiftState = 'not-started' | 'working' | 'on-break' | 'finished';

/** Where the user stands in today's shift, derived from GET /att/status. */
export function resolveShiftState(status: AttStatusResponse | undefined, onBreak: boolean): ShiftState {
  if (status?.checkedIn) return onBreak ? 'on-break' : 'working';
  if (status?.attendance?.checkOut || status?.endTime) return 'finished';
  return 'not-started';
}

function shiftStateMeta(state: ShiftState): { icon: typeof LogIn; pillClass: string; dotClass: string } {
  switch (state) {
    case 'working':
      return { icon: PlayCircle, pillClass: 'bg-emerald-500/10 text-emerald-600', dotClass: 'bg-emerald-500 animate-pulse' };
    case 'on-break':
      return { icon: Coffee, pillClass: 'bg-chart-2/10 text-chart-2', dotClass: 'bg-chart-2' };
    case 'finished':
      return { icon: LogOut, pillClass: 'bg-muted text-muted-foreground', dotClass: 'bg-muted-foreground' };
    case 'not-started':
      return { icon: LogIn, pillClass: 'bg-primary/10 text-primary', dotClass: 'bg-primary' };
    default: {
      const _exhaustive: never = state;
      return _exhaustive;
    }
  }
}

function timeOfDayKey(date: Date): 'morning' | 'afternoon' | 'evening' {
  const hour = date.getHours();
  if (hour < 12) return 'morning';
  if (hour < 18) return 'afternoon';
  return 'evening';
}

interface DashboardHeroProps {
  firstName?: string | null;
  status: AttStatusResponse | undefined;
  onBreak: boolean;
  isLoading: boolean;
  /** The clock-in / break / clock-out control. */
  children: ReactNode;
}

/**
 * Top-of-dashboard card: greeting, today's shift state, schedule and next step, wrapping the
 * attendance control so users always see where they stand before acting.
 */
export function DashboardHero({ firstName, status, onBreak, isLoading, children }: DashboardHeroProps) {
  const { t } = useTranslation('screens');
  const state = resolveShiftState(status, onBreak);
  const meta = shiftStateMeta(state);
  const StateIcon = meta.icon;
  const tz = status?.schedule?.timezone ?? null;
  const startedAt = status?.startTime ? formatAttendanceClockTime(status.startTime, tz) : '';
  const schedule = status?.schedule;

  return (
    <Card
      className="gap-0 overflow-hidden bg-gradient-to-br from-primary/[0.06] via-card to-card p-0 shadow-sm sm:gap-0 sm:p-0"
      data-tour="dashboard-hero"
    >
      <div className="flex flex-col gap-3 border-b border-border/60 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="min-w-0">
          <h1 className="truncate text-lg font-semibold text-foreground sm:text-xl">
            {t(`dashboardHome.greeting.${timeOfDayKey(new Date())}`, { name: firstName ?? '' }).trim()}
          </h1>
          <p className="text-xs text-muted-foreground sm:text-sm">{t('dashboardHome.subtitle')}</p>
        </div>
        <div className="flex w-full min-w-0 flex-nowrap items-center gap-1.5 overflow-x-auto [scrollbar-width:none] sm:w-auto sm:shrink-0 sm:gap-2 sm:overflow-visible [&::-webkit-scrollbar]:hidden">
          {isLoading && !status ? (
            <Skeleton className="h-7 w-32 shrink-0" />
          ) : (
            <span
              className={cn(
                'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-1 text-xs font-semibold sm:px-2.5',
                meta.pillClass,
              )}
              role="status"
            >
              <span className={cn('size-2 rounded-full', meta.dotClass)} aria-hidden />
              <StateIcon className="size-3.5" aria-hidden />
              {t(`dashboardHome.state.${state}`)}
              {startedAt && state !== 'not-started' ? ` · ${t('dashboardHome.since', { time: startedAt })}` : null}
            </span>
          )}
          {schedule?.isWorkingDay && schedule.startTime && schedule.endTime ? (
            <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md bg-muted px-2 py-1 text-xs text-muted-foreground sm:px-2.5">
              <CalendarClock className="size-3.5" aria-hidden />
              {t('dashboardHome.schedule', { start: schedule.startTime, end: schedule.endTime })}
            </span>
          ) : schedule && !schedule.isWorkingDay ? (
            <span className="shrink-0 whitespace-nowrap rounded-md bg-muted px-2 py-1 text-xs text-muted-foreground sm:px-2.5">
              {t('dashboardHome.dayOff')}
            </span>
          ) : null}
        </div>
      </div>
      <div className="px-2 py-5 sm:px-6">{children}</div>
      <div className="border-t border-border/60 px-4 py-2 sm:px-6">
        <DashboardNextAction nextAction={status?.nextAction} isLoading={isLoading} />
      </div>
    </Card>
  );
}
