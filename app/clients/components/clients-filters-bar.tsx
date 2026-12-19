'use client';

import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { CircleDot, Filter, Layers } from 'lucide-react';
import { filterGlyphNode } from '@/lib/filter-glyphs';
import {
  SearchableOptionListPicker,
  type SearchableOptionRow,
} from '@/components/filters/searchable-filter-comboboxes';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input, filterToolbarSearchInputClassName } from '@/components/ui/input';
import { XIcon } from '@/lib/icons';
import {
  CLIENT_CATEGORY_PRESETS,
  CLIENT_STATUS_FILTER_OPTIONS,
  type ClientCategoryFilterValue,
  type ClientStatusFilterValue,
} from '@/lib/client-filter-utils';
import {
  COMPACT_MOBILE_ICON_CLASS,
  COMPACT_MOBILE_LABEL_CLASS,
} from '@/lib/compact-mobile-action';
import { cn } from '@/lib/utils';
import { statusFilterIconClass } from '@/lib/status-filter-icon';

const selectTriggerClass =
  'h-9 border-border bg-background text-foreground sm:w-auto';

export interface ClientsFilterControlsProps {
  layout: 'row' | 'stack';
  statusFilter: ClientStatusFilterValue;
  onStatusFilterChange: (v: ClientStatusFilterValue) => void;
  categoryFilter: ClientCategoryFilterValue;
  onCategoryFilterChange: (v: ClientCategoryFilterValue) => void;
}

export function ClientsFilterControls({
  layout,
  statusFilter,
  onStatusFilterChange,
  categoryFilter,
  onCategoryFilterChange,
}: ClientsFilterControlsProps) {
  const { t } = useTranslation('screens');
  const row = layout === 'row';
  const statusTrigger = row
    ? 'h-9 min-w-0 w-[160px] shrink-0'
    : 'h-9 w-full min-w-0';
  const categoryTrigger = row
    ? 'h-9 min-w-0 w-[150px] shrink-0'
    : 'h-9 w-full min-w-0';

  const statusPickerOptions = React.useMemo<SearchableOptionRow[]>(
    () =>
      CLIENT_STATUS_FILTER_OPTIONS.filter((o) => o.value !== 'all').map((opt) => {
        const Icon = opt.icon;
        return {
          value: opt.value,
          label: t(opt.labelKey),
          icon: (
            <Icon className={cn('size-4 shrink-0', statusFilterIconClass(opt.value))} />
          ),
        };
      }),
    [t]
  );

  const categoryPickerOptions = React.useMemo<SearchableOptionRow[]>(
    () =>
      CLIENT_CATEGORY_PRESETS.filter((o) => o.value !== 'all').map((opt) => ({
        value: opt.value,
        label: t(opt.labelKey),
        icon: filterGlyphNode(opt.value, 'client-category'),
      })),
    [t]
  );

  const wrapClass = row
    ? 'flex flex-nowrap items-center gap-2'
    : 'flex w-full flex-col gap-4';

  return (
    <div className={wrapClass}>
      <div className={cn('flex items-center gap-1 min-w-0', !row && 'w-full')}>
        <SearchableOptionListPicker
          selectedValue={statusFilter}
          onValueChange={(v) => onStatusFilterChange(v as ClientStatusFilterValue)}
          options={statusPickerOptions}
          placeholderLabelWhenAll={t('actions.allStatuses')}
          searchPlaceholder={t('chrome.planning.searchStatuses')}
          emptyMessage={t('actions.noStatusFound')}
          triggerIcon={<CircleDot className="size-4 shrink-0" />}
          triggerClassName={statusTrigger}
        />
        {statusFilter !== 'all' ? (
          <button
            type="button"
            onClick={() => onStatusFilterChange('all')}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded p-0.5 hover:bg-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-ring [&_svg]:pointer-events-auto"
            aria-label={t('actions.clearStatusFilter')}
          >
            <XIcon className="size-4 text-muted-foreground" />
          </button>
        ) : null}
      </div>

      <div className={cn('flex items-center gap-1 min-w-0', !row && 'w-full')}>
        <SearchableOptionListPicker
          selectedValue={categoryFilter}
          onValueChange={(v) => onCategoryFilterChange(v as ClientCategoryFilterValue)}
          options={categoryPickerOptions}
          placeholderLabelWhenAll={t('chrome.clients.allCategories')}
          searchPlaceholder={t('chrome.clients.searchCategories')}
          emptyMessage={t('chrome.clients.noCategoryFound')}
          triggerIcon={<Layers className="size-4 shrink-0" />}
          triggerClassName={categoryTrigger}
        />
        {categoryFilter !== 'all' ? (
          <button
            type="button"
            onClick={() => onCategoryFilterChange('all')}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded p-0.5 hover:bg-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-ring [&_svg]:pointer-events-auto"
            aria-label={t('chrome.lists.clearCategoryFilter')}
          >
            <XIcon className="size-4 text-muted-foreground" />
          </button>
        ) : null}
      </div>
    </div>
  );
}

export interface ClientsFiltersBarProps
  extends Omit<ClientsFilterControlsProps, 'layout'> {
  searchInput: string;
  onSearchChange: (value: string) => void;
  actions?: React.ReactNode;
}

export function ClientsFiltersBar({
  searchInput,
  onSearchChange,
  actions,
  ...filterProps
}: ClientsFiltersBarProps) {
  const { t } = useTranslation('screens');
  const [filtersDialogOpen, setFiltersDialogOpen] = React.useState(false);

  React.useEffect(() => {
    function onResize() {
      if (typeof window !== 'undefined' && window.innerWidth >= 768) {
        setFiltersDialogOpen(false);
      }
    }
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  function renderSearchField(className?: string) {
    return (
      <div
        className={cn(
          'relative min-w-0 shrink-0 md:w-56 md:max-w-[16rem]',
          className
        )}
      >
        <Input
          placeholder={t('forms.clients.searchPlaceholder')}
          value={searchInput}
          onChange={(e) => onSearchChange(e.target.value)}
          className={cn(filterToolbarSearchInputClassName, searchInput && 'pr-8')}
        />
        {searchInput ? (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 hover:bg-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-ring text-muted-foreground"
            aria-label={t('actions.clearSearch')}
          >
            <XIcon className="size-4" />
          </button>
        ) : null}
      </div>
    );
  }

  return (
    <div className="mb-4 flex shrink-0 flex-col gap-3" data-tour="clients-toolbar">
      <div className="flex w-full min-w-0 items-center justify-end gap-2 overflow-x-auto md:hidden [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
        <Button
          type="button"
          variant="outline"
          compactMobile
          className={selectTriggerClass}
          onClick={() => setFiltersDialogOpen(true)}
          aria-label={t('actions.filter')}
        >
          <Filter className={COMPACT_MOBILE_ICON_CLASS} aria-hidden />
          <span className={COMPACT_MOBILE_LABEL_CLASS}>{t('actions.filter')}</span>
        </Button>
        {renderSearchField('w-full')}
        {actions}
      </div>

      <Dialog open={filtersDialogOpen} onOpenChange={setFiltersDialogOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto md:max-w-md">
          <DialogHeader>
            <DialogTitle>{t('actions.filters')}</DialogTitle>
            <DialogDescription>
              {t('chrome.clients.filtersDescription')}
            </DialogDescription>
          </DialogHeader>
          <ClientsFilterControls {...filterProps} layout="stack" />
        </DialogContent>
      </Dialog>

      <div className="hidden md:flex w-full min-w-0 items-center justify-between gap-3">
        <div className="min-w-0 flex-1 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
          <div className="flex w-max max-w-full flex-nowrap items-center gap-2">
            <ClientsFilterControls {...filterProps} layout="row" />
          </div>
        </div>
        <div className="flex shrink-0 flex-nowrap items-center gap-2">
          {renderSearchField()}
          {actions}
        </div>
      </div>
    </div>
  );
}
