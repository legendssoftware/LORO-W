'use client';

import * as React from 'react';
import { Building2, Filter, Radio } from 'lucide-react';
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
import { cn } from '@/lib/utils';

export type CameraOnlineFilter = 'all' | 'online' | 'offline';

const ONLINE_OPTIONS: SearchableOptionRow[] = [
  {
    value: 'online',
    label: 'Online',
    icon: <Radio className="size-4 shrink-0 text-green-600 dark:text-green-400" />,
  },
  {
    value: 'offline',
    label: 'Offline',
    icon: <Radio className="size-4 shrink-0 text-red-600 dark:text-red-400" />,
  },
];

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
  branchOptions: { value: string; label: string }[];
  actions?: React.ReactNode;
}) {
  const [mobileFiltersOpen, setMobileFiltersOpen] = React.useState(false);

  const branchPickerOptions = React.useMemo<SearchableOptionRow[]>(
    () =>
      branchOptions.map((b) => ({
        value: b.value,
        label: b.label,
        icon: <Building2 className="size-4 shrink-0 text-muted-foreground" />,
      })),
    [branchOptions]
  );

  const filters = (
    <>
      <div className="flex min-w-0 items-center gap-1">
        <SearchableOptionListPicker
          selectedValue={onlineFilter}
          onValueChange={(v) => onOnlineFilterChange(v as CameraOnlineFilter)}
          options={ONLINE_OPTIONS}
          allOptionValue="all"
          placeholderLabelWhenAll="All status"
          searchPlaceholder="Search status…"
          emptyMessage="No status found"
          triggerIcon={<Radio className="size-4 shrink-0" />}
          triggerClassName={cn(
            reportsFilterSelectTriggerClass,
            'min-w-[140px] justify-between font-normal'
          )}
        />
        <FilterClearButton
          visible={onlineFilter !== 'all'}
          onClear={() => onOnlineFilterChange('all')}
          label="Clear status filter"
        />
      </div>
      <div className="flex min-w-0 items-center gap-1">
        <SearchableOptionListPicker
          selectedValue={branchFilter}
          onValueChange={onBranchFilterChange}
          options={branchPickerOptions}
          allOptionValue="all"
          placeholderLabelWhenAll="All branches"
          searchPlaceholder="Search branches…"
          emptyMessage="No branch found"
          triggerIcon={<Building2 className="size-4 shrink-0" />}
          triggerClassName={cn(
            reportsFilterSelectTriggerClass,
            'min-w-[160px] justify-between font-normal'
          )}
        />
        <FilterClearButton
          visible={branchFilter !== 'all'}
          onClear={() => onBranchFilterChange('all')}
          label="Clear branch filter"
        />
      </div>
    </>
  );

  const searchField = (
    <div className="relative w-full min-w-[200px] max-w-sm sm:w-[240px]">
      <Input
        value={search}
        onChange={(e) => onSearchChange(e.target.value)}
        placeholder="Search by name, MAC, or IP"
        className={cn(filterToolbarSearchInputClassName, search && 'pr-8')}
      />
      {search ? (
        <button
          type="button"
          className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          onClick={() => onSearchChange('')}
          aria-label="Clear search"
        >
          <XIcon className="size-4" />
        </button>
      ) : null}
    </div>
  );

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="hidden min-w-0 items-center gap-2 sm:flex">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
          {filters}
        </div>
        <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
          {searchField}
          {actions}
        </div>
      </div>

      <div className="flex min-w-0 flex-col gap-2 sm:hidden">
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="shrink-0"
            onClick={() => setMobileFiltersOpen(true)}
          >
            <Filter className="size-4" />
            Filter
          </Button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="min-w-0 flex-1">{searchField}</div>
          {actions}
        </div>
      </div>

      <Dialog open={mobileFiltersOpen} onOpenChange={setMobileFiltersOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Filters</DialogTitle>
            <DialogDescription>
              Filter cameras by status and branch.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-3">{filters}</div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
