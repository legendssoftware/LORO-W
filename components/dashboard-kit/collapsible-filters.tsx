'use client';

import { useId, useState, type ReactNode } from 'react';
import { ChevronDown, SlidersHorizontal } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface CollapsibleFiltersProps {
  /** Short text describing the active filters, always visible. */
  summary?: ReactNode;
  children: ReactNode;
  className?: string;
}

/**
 * Per-section filter area. Always expanded from `md` up; on small screens it collapses behind a
 * "Filters" toggle while the active-filter summary stays visible.
 */
export function CollapsibleFilters({ summary, children, className }: CollapsibleFiltersProps) {
  const { t } = useTranslation('screens');
  const [isOpen, setIsOpen] = useState(false);
  const contentId = useId();

  return (
    <div className={cn('space-y-2', className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        {summary ? (
          <p className="min-w-0 flex-1 truncate text-xs text-muted-foreground" aria-live="polite">
            {summary}
          </p>
        ) : (
          <span />
        )}
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="md:hidden"
          aria-expanded={isOpen}
          aria-controls={contentId}
          onClick={() => setIsOpen((open) => !open)}
        >
          <SlidersHorizontal className="mr-1.5 size-3.5" aria-hidden />
          {t('dashboardKit.filters')}
          <ChevronDown className={cn('ml-1 size-3.5 transition-transform', isOpen && 'rotate-180')} aria-hidden />
        </Button>
      </div>
      <div id={contentId} className={cn(isOpen ? 'block' : 'hidden', 'md:block')}>
        {children}
      </div>
    </div>
  );
}
