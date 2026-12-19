'use client';

import { useMemo } from 'react';
import { format } from 'date-fns';
import { Bell, AlertTriangle, CalendarClock, ChevronDown } from 'lucide-react';
import { useTasks } from '@/api/hooks';
import { formatUtcYmd, utcToday } from '@/lib/utils/overview-daily-summary';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import { cn } from '@/lib/utils';
import type { Task } from '@/api/types/tasks';
import { useTranslation } from 'react-i18next';

function addUtcDays(d: Date, days: number): Date {
  const next = new Date(d);
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

interface PlanningRemindersPanelProps {
  onOpenTask: (task: Task) => void;
  className?: string;
  /** When true, render without aside chrome (for dialogs). */
  embedded?: boolean;
}

export function PlanningRemindersPanel({
  onOpenTask,
  className,
  embedded = false,
}: PlanningRemindersPanelProps) {
  const { t } = useTranslation('screens');
  const today = utcToday();
  const todayYmd = formatUtcYmd(today);
  const weekEndYmd = formatUtcYmd(addUtcDays(today, 7));

  const dueTodayQuery = useTasks({
    page: 1,
    limit: 50,
    startDate: todayYmd,
    endDate: todayYmd,
  });

  const overdueQuery = useTasks({
    page: 1,
    limit: 50,
    isOverdue: true,
  });

  const upcomingQuery = useTasks({
    page: 1,
    limit: 30,
    startDate: formatUtcYmd(addUtcDays(today, 1)),
    endDate: weekEndYmd,
  });

  const dueToday = useMemo(
    () =>
      (dueTodayQuery.data?.data ?? []).filter(
        (t) => t.status !== 'COMPLETED' && t.status !== 'CANCELLED'
      ),
    [dueTodayQuery.data?.data]
  );

  const overdue = overdueQuery.data?.data ?? [];

  const upcoming = useMemo(
    () =>
      (upcomingQuery.data?.data ?? []).filter(
        (t) => t.status !== 'COMPLETED' && t.status !== 'CANCELLED'
      ),
    [upcomingQuery.data?.data]
  );

  const isLoading =
    dueTodayQuery.isLoading || overdueQuery.isLoading || upcomingQuery.isLoading;

  function renderSection(
    title: string,
    icon: React.ReactNode,
    tasks: Task[],
    options?: { tone?: 'danger' | 'default'; defaultOpen?: boolean }
  ) {
    const tone = options?.tone;
    const defaultOpen = options?.defaultOpen ?? false;

    return (
      <Collapsible defaultOpen={defaultOpen} className="space-y-2">
        <CollapsibleTrigger
          className="flex w-full items-center justify-between gap-2 text-sm font-medium text-foreground outline-none hover:opacity-80 [&[data-state=open]>svg:last-child]:rotate-180"
          aria-label={`${title}, ${tasks.length} tasks`}
        >
          <div className="flex min-w-0 items-center gap-2">
            {icon}
            <span>{title}</span>
            <span className="text-muted-foreground">({tasks.length})</span>
          </div>
          <ChevronDown
            className="size-4 shrink-0 text-muted-foreground transition-transform"
            aria-hidden
          />
        </CollapsibleTrigger>
        <CollapsibleContent className="space-y-2 pt-0">
          {tasks.length === 0 ? (
            <p className="text-xs text-muted-foreground">None</p>
          ) : (
            <ul className="space-y-1">
              {tasks.map((t) => (
                <li key={t.uid}>
                  <button
                    type="button"
                    className={cn(
                      'w-full rounded-md border px-2 py-1.5 text-left text-xs transition-colors hover:bg-muted/60',
                      tone === 'danger' &&
                        'border-red-200 bg-red-50/50 dark:border-red-900 dark:bg-red-950/30'
                    )}
                    onClick={() => onOpenTask(t)}
                  >
                    <span className="font-medium line-clamp-1">{t.title}</span>
                    {t.deadline && (
                      <span className="mt-0.5 block text-muted-foreground">
                        {format(new Date(t.deadline), 'PPp')}
                      </span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </CollapsibleContent>
      </Collapsible>
    );
  }

  const body = (
    <>
      <div className="mb-3 flex shrink-0 items-center gap-2">
        <Bell className="size-4 text-violet-600" />
        <h2 className="text-sm font-semibold">{t('chrome.planning.reminders')}</h2>
      </div>
      {isLoading ? (
        <p className="text-xs text-muted-foreground">Loading…</p>
      ) : (
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto">
          {renderSection(
            'Due today',
            <CalendarClock className="size-3.5 text-violet-600" />,
            dueToday,
            { defaultOpen: true }
          )}
          {renderSection(
            'Overdue',
            <AlertTriangle className="size-3.5 text-red-600" />,
            overdue,
            { tone: 'danger' }
          )}
          {renderSection(
            'Next 7 days',
            <CalendarClock className="size-3.5 text-muted-foreground" />,
            upcoming
          )}
        </div>
      )}
    </>
  );

  if (embedded) {
    return (
      <div
        className={cn('flex min-h-0 w-full flex-col overflow-hidden p-4', className)}
        data-tour="planning-reminders"
      >
        {body}
      </div>
    );
  }

  return (
    <aside
      className={cn(
        'flex min-h-0 w-full flex-1 flex-col overflow-hidden rounded-lg border bg-card p-4',
        'lg:h-full lg:w-72 lg:flex-none lg:self-stretch',
        className
      )}
      data-tour="planning-reminders"
    >
      {body}
    </aside>
  );
}
