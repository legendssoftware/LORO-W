'use client';

import * as React from 'react';
import { Building2, Radio } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ResponsiveFilterToolbar } from '@/components/filters/responsive-filter-toolbar';
import {
  SearchableOptionListPicker,
  reportsFilterSelectTriggerClass,
  type SearchableOptionRow,
} from '@/components/filters/searchable-filter-comboboxes';
import { Input, filterToolbarSearchInputClassName } from '@/components/ui/input';
import { XIcon } from '@/lib/icons';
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
  viewToggle,
}: {
  search: string;
  onSearchChange: (value: string) => void;
  onlineFilter: CameraOnlineFilter;
  onOnlineFilterChange: (value: CameraOnlineFilter) => void;
  branchFilter: string;
  onBranchFilterChange: (value: string) => void;
  branchOptions: { value: string; label: string; flag?: string }[];
  actions?: React.ReactNode;
  /** Grid/list toggle; stays visible on mobile. */
  viewToggle?: React.ReactNode;
}) {
  const { t } = useTranslation('screens');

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
    <div className="relative w-full">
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
    <ResponsiveFilterToolbar
      filters={filters}
      activeFilterCount={(onlineFilter !== 'all' ? 1 : 0) + (branchFilter !== 'all' ? 1 : 0)}
      onClearFilters={() => {
        onOnlineFilterChange('all');
        onBranchFilterChange('all');
      }}
      dialogTitle={t('pages.cameras.filters.title')}
      dialogDescription={t('pages.cameras.filters.description')}
      leading={viewToggle}
      search={searchField}
      actions={actions}
    />
  );
}
