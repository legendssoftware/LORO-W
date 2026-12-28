'use client';

import { useState, type ReactNode } from 'react';
import { ChevronDown, SlidersHorizontal } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface SectionFiltersProps {
  /** Human-readable summary of the active filters, always visible. */
  summary: readonly (string | null | undefined | false)[];
  children: ReactNode;
  className?: string;
}

/**
 * Per-section filter block. Filters render inline from `md` up; on mobile they collapse
 * behind a toggle. The active-filter summary is always shown so users know what the section covers.
 */
export function SectionFilters({ summary, children, className }: SectionFiltersProps) {
  const { t } = useTranslation('screens');
  const [isOpen, setIsOpen] = useState(false);
  const chips = summary.filter((item): item is string => Boolean(item));

  return (
    <div className={cn('rounded-lg border border-border/70 bg-card p-3 shadow-sm', className)}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
          <SlidersHorizontal className="size-3.5" aria-hidden />
          {t('dashboardKit.showing')}
        </span>
        {chips.map((chip) => (
          <span key={chip} className="rounded bg-violet-600/10 px-2 py-0.5 text-xs font-medium text-violet-700 dark:text-violet-300">
            {chip}
          </span>
        ))}
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="ml-auto h-7 md:hidden"
          aria-expanded={isOpen}
          onClick={() => setIsOpen((open) => !open)}
        >
          {t('dashboardKit.filters')}
          <ChevronDown className={cn('ml-1 size-3.5 transition-transform', isOpen && 'rotate-180')} aria-hidden />
        </Button>
      </div>
      <div className={cn('mt-3', isOpen ? 'block' : 'hidden', 'md:block')}>{children}</div>
    </div>
  );
}
