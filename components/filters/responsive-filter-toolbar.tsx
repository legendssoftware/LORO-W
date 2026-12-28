'use client';

import * as React from 'react';
import { Filter } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

export interface ResponsiveFilterToolbarProps {
  /** Filter pickers. Rendered inline from `md` up, and in a dialog below `md` (unless `mobileInlineFilters`). */
  filters?: React.ReactNode;
  /** Number of non-default filters; shown as a badge on the mobile Filter button. */
  activeFilterCount?: number;
  /** Search field. Full-width second row below `md`; inline before actions from `md` up. */
  search?: React.ReactNode;
  /** Action buttons (use `compactMobile` so they are icon-only below `md`). */
  actions?: React.ReactNode;
  /** Controls that always stay inline (e.g. view toggle), placed after the filters. */
  leading?: React.ReactNode;
  /**
   * Keep filters inline on mobile instead of collapsing them into the Filter dialog.
   * Use for pages with a single filter whose trigger is already icon-only (`compactTriggerOnMobile`).
   */
  mobileInlineFilters?: boolean;
  onClearFilters?: () => void;
  dialogTitle?: string;
  dialogDescription?: string;
  className?: string;
  /** Spread onto the filters container (e.g. tour attributes). */
  filtersProps?: { "data-tour"?: string };
  /** Spread onto the actions container (e.g. tour attributes). */
  actionsProps?: { "data-tour"?: string };
}

/**
 * Shared list-page toolbar: labelled filters on desktop, a single Filter icon (or icon-only
 * triggers) on mobile, with search on its own row so it can never overlap other controls.
 */
export function ResponsiveFilterToolbar({
  filters,
  activeFilterCount = 0,
  search,
  actions,
  leading,
  mobileInlineFilters = false,
  onClearFilters,
  dialogTitle,
  dialogDescription,
  className,
  filtersProps,
  actionsProps,
}: ResponsiveFilterToolbarProps) {
  const { t } = useTranslation('screens');
  const [open, setOpen] = React.useState(false);
  const hasFilters = filters != null && filters !== false;
  const filterLabel = t('actions.filters');

  return (
    <div className={cn('flex w-full min-w-0 flex-wrap items-center gap-2', className)}>
      {hasFilters && mobileInlineFilters ? (
        <div className="flex min-w-0 flex-wrap items-center gap-2" {...filtersProps}>
          {filters}
        </div>
      ) : null}
      {hasFilters && !mobileInlineFilters ? (
        <>
          <div className="hidden min-w-0 flex-wrap items-center gap-2 md:flex" {...filtersProps}>
            {filters}
          </div>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className={cn(
              'relative md:hidden',
              activeFilterCount > 0 && 'ring-2 ring-violet-500/40'
            )}
            onClick={() => setOpen(true)}
            aria-label={filterLabel}
            title={filterLabel}
          >
            <Filter className="size-4" aria-hidden />
            {activeFilterCount > 0 ? (
              <span className="absolute -right-1 -top-1 flex size-4 items-center justify-center rounded-full bg-violet-600 text-[10px] font-medium text-white">
                {activeFilterCount}
              </span>
            ) : null}
          </Button>
        </>
      ) : null}
      {leading ? <div className="flex shrink-0 items-center gap-2">{leading}</div> : null}
      {search ? (
        <div className="order-last w-full min-w-0 md:order-none md:ml-auto md:w-64 md:max-w-sm">
          {search}
        </div>
      ) : null}
      {actions ? (
        <div
          className={cn('ml-auto flex shrink-0 items-center gap-2', search && 'md:ml-0')}
          {...actionsProps}
        >
          {actions}
        </div>
      ) : null}

      {hasFilters && !mobileInlineFilters ? (
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent className="md:max-w-md">
            <DialogHeader>
              <DialogTitle>{dialogTitle ?? filterLabel}</DialogTitle>
              {dialogDescription ? (
                <DialogDescription>{dialogDescription}</DialogDescription>
              ) : null}
            </DialogHeader>
            <div className="flex flex-col gap-3 [&_[role=combobox]]:w-full [&>*]:w-full">
              {filters}
            </div>
            {onClearFilters && activeFilterCount > 0 ? (
              <DialogFooter>
                <Button type="button" variant="outline" onClick={onClearFilters}>
                  {t('actions.clearFilters')}
                </Button>
              </DialogFooter>
            ) : null}
          </DialogContent>
        </Dialog>
      ) : null}
    </div>
  );
}
