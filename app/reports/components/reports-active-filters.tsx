'use client';

import { useMemo } from 'react';
import { CalendarIcon, Filter } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { getBranchDisplayLabel, type BranchListItem } from '@/api/types/branch';
import type { ReportsFilterUserPickable } from '@/components/filters/searchable-filter-comboboxes';
import { formatUtcCalendarLabel } from '@/lib/utils/overview-daily-summary';
import { cn } from '@/lib/utils';

export interface ReportsActiveFiltersProps {
  startDate?: Date;
  endDate?: Date;
  /** Overrides the date chip (e.g. "All time"). */
  dateLabel?: string;
  branches?: BranchListItem[];
  selectedBranchId?: string;
  users?: ReportsFilterUserPickable[];
  selectedUserId?: string;
  selectedCountry?: string;
  className?: string;
}

/** Always-visible chips describing what a report section is filtered to. */
export function ReportsActiveFilters({
  startDate,
  endDate,
  dateLabel,
  branches = [],
  selectedBranchId = 'all',
  users = [],
  selectedUserId = 'all',
  selectedCountry = 'all',
  className,
}: ReportsActiveFiltersProps) {
  const { t } = useTranslation('screens');

  const chips = useMemo(() => {
    const out: string[] = [];
    if (selectedBranchId !== 'all') {
      const branch = branches.find((b) => String(b.uid) === selectedBranchId);
      out.push(branch ? getBranchDisplayLabel(branch) : t('actions.allBranches'));
    }
    if (selectedUserId !== 'all') {
      const user = users.find((u) => String(u.uid) === selectedUserId);
      if (user) out.push([user.name, user.surname].filter(Boolean).join(' ') || user.email || '');
    }
    if (selectedCountry !== 'all') out.push(selectedCountry);
    return out.filter(Boolean);
  }, [branches, selectedBranchId, users, selectedUserId, selectedCountry, t]);

  const range =
    dateLabel ??
    (startDate && endDate
      ? `${formatUtcCalendarLabel(startDate)} – ${formatUtcCalendarLabel(endDate)}`
      : null);

  if (!range && chips.length === 0) return null;

  return (
    <div
      className={cn('flex min-w-0 flex-wrap items-center gap-1.5 text-xs text-muted-foreground', className)}
      aria-live="polite"
      data-slot="reports-active-filters"
    >
      {range ? (
        <span className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-1 font-medium text-foreground">
          <CalendarIcon className="size-3" aria-hidden />
          {range}
        </span>
      ) : null}
      {chips.length > 0 ? (
        chips.map((chip) => (
          <span key={chip} className="inline-flex items-center gap-1 rounded-md bg-primary/10 px-2 py-1 font-medium text-primary">
            <Filter className="size-3" aria-hidden />
            {chip}
          </span>
        ))
      ) : branches.length > 0 || users.length > 0 ? (
        <span className="px-1">{t('dashboardKit.allData')}</span>
      ) : null}
    </div>
  );
}
