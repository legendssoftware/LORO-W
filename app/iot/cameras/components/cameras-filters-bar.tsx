'use client';

import * as React from 'react';
import { Building2, Filter, Radio } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  SearchableOptionListPicker,
  reportsFilterSelectTriggerClass,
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
  COMPACT_MOBILE_ICON_CLASS,
  COMPACT_MOBILE_LABEL_CLASS,
} from '@/lib/compact-mobile-action';
import { cn } from '@/lib/utils';

export type CameraOnlineFilter = 'all' | 'online' | 'offline';

function FilterClearButton({
  visible,
  onClear,
  label,
}: {
  visible: boolean;
  onClear: () => void;
  label: string;
}) {
  if (!visible) return null;
  return (
    <button
      type="button"
      onClick={onClear}
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded p-0.5 hover:bg-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-ring [&_svg]:pointer-events-auto"
      aria-label={label}
    >
      <XIcon className="size-4 text-muted-foreground" />
    </button>
  );
}

export function CamerasFiltersBar({
  search,
  onSearchChange,
  onlineFilter,
  onOnlineFilterChange,
  branchFilter,
  onBranchFilterChange,
  branchOptions,
  actions,
}: {
  search: string;
  onSearchChange: (value: string) => void;
  onlineFilter: CameraOnlineFilter;
  onOnlineFilterChange: (value: CameraOnlineFilter) => void;
  branchFilter: string;
  onBranchFilterChange: (value: string) => void;
  branchOptions: { value: string; label: string; flag?: string }[];
  actions?: React.ReactNode;
}) {
  const { t } = useTranslation('screens');
  const [mobileFiltersOpen, setMobileFiltersOpen] = React.useState(false);

  const onlineOptions = React.useMemo<SearchableOptionRow[]>(
    () => [
      {
        value: 'online',
        label: t('pages.cameras.filters.online'),
        icon: <Radio className="size-4 shrink-0 text-green-600 dark:text-green-400" />,
      },
      {
        value: 'offline',
        label: t('pages.cameras.filters.offline'),
        icon: <Radio className="size-4 shrink-0 text-red-600 dark:text-red-400" />,
      },
    ],
    [t]
  );

  const branchPickerOptions = React.useMemo<SearchableOptionRow[]>(
    () =>
      branchOptions.map((b) => ({
        value: b.value,
        label: b.label,
        icon: (
          <span className="shrink-0 text-base leading-none" aria-hidden>
            {b.flag ?? '🌍'}
          </span>
        ),
      })),
    [branchOptions]
  );

  const filters = (
    <>
      <div className="flex min-w-0 items-center gap-1">
        <SearchableOptionListPicker
          selectedValue={onlineFilter}
          onValueChange={(v) => onOnlineFilterChange(v as CameraOnlineFilter)}
          options={onlineOptions}
          allOptionValue="all"
          placeholderLabelWhenAll={t('pages.cameras.filters.allStatus')}
          searchPlaceholder={t('pages.cameras.filters.searchStatus')}
          emptyMessage={t('pages.cameras.filters.noStatus')}
          triggerIcon={<Radio className="size-4 shrink-0" />}
          triggerClassName={cn(
            reportsFilterSelectTriggerClass,
            'min-w-[140px] justify-between font-normal'
          )}
        />
        <FilterClearButton
          visible={onlineFilter !== 'all'}
          onClear={() => onOnlineFilterChange('all')}
          label={t('pages.cameras.filters.clearStatus')}
        />
      </div>
      <div className="flex min-w-0 items-center gap-1">
        <SearchableOptionListPicker
          selectedValue={branchFilter}
          onValueChange={onBranchFilterChange}
          options={branchPickerOptions}
          allOptionValue="all"
          placeholderLabelWhenAll={t('pages.cameras.filters.allBranches')}
          searchPlaceholder={t('pages.cameras.filters.searchBranches')}
          emptyMessage={t('pages.cameras.filters.noBranch')}
          triggerIcon={<Building2 className="size-4 shrink-0" />}
          triggerClassName={cn(
            reportsFilterSelectTriggerClass,
            'min-w-[160px] justify-between font-normal'
          )}
        />
        <FilterClearButton
          visible={branchFilter !== 'all'}
          onClear={() => onBranchFilterChange('all')}
          label={t('pages.cameras.filters.clearBranch')}
        />
      </div>
    </>
  );

  const searchField = (
    <div className="relative min-w-[8rem] w-full max-w-sm shrink md:w-[240px]">
      <Input
        value={search}
        onChange={(e) => onSearchChange(e.target.value)}
        placeholder={t('pages.cameras.filters.searchPlaceholder')}
        className={cn(filterToolbarSearchInputClassName, search && 'pr-8')}
      />
      {search ? (
        <button
          type="button"
          className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          onClick={() => onSearchChange('')}
          aria-label={t('pages.cameras.filters.clearSearch')}
        >
          <XIcon className="size-4" />
        </button>
      ) : null}
    </div>
  );

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="flex w-full min-w-0 flex-nowrap items-center gap-2 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
        <div className="hidden min-w-0 flex-nowrap items-center gap-2 md:flex">
          {filters}
        </div>
        <Button
          type="button"
          variant="outline"
          compactMobile
          className="shrink-0 md:hidden"
          onClick={() => setMobileFiltersOpen(true)}
          aria-label={t('pages.cameras.filters.filter')}
        >
          <Filter className={COMPACT_MOBILE_ICON_CLASS} aria-hidden />
          <span className={COMPACT_MOBILE_LABEL_CLASS}>
            {t('pages.cameras.filters.filter')}
          </span>
        </Button>
        <div className="flex min-w-0 flex-1 flex-nowrap items-center justify-end gap-2">
          {searchField}
          {actions}
        </div>
      </div>

      <Dialog open={mobileFiltersOpen} onOpenChange={setMobileFiltersOpen}>
        <DialogContent className="md:max-w-md">
          <DialogHeader>
            <DialogTitle>{t('pages.cameras.filters.title')}</DialogTitle>
            <DialogDescription>
              {t('pages.cameras.filters.description')}
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-3">{filters}</div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
