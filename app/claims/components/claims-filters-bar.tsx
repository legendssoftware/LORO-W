'use client';

import { useTranslation } from 'react-i18next';
import * as React from 'react';
import type { DateRange } from 'react-day-picker';
import {
  Ban,
  Banknote,
  CalendarIcon,
  CheckCircle2,
  CircleDot,
  Filter,
  FolderOpen,
  LayoutGrid,
  List,
  XCircle,
} from 'lucide-react';
import type { BranchListItem } from '@/api/types/branch';
import {
  SearchableOptionListPicker,
  SearchableUserPicker,
  reportsFilterPortalHighZ,
  reportsFilterSelectTriggerClass,
  type ReportsFilterUserPickable,
  type SearchableOptionRow,
} from '@/components/filters/searchable-filter-comboboxes';
import {
  formatUtcCalendarLabel,
  formatUtcYmd,
  getUtcMonthRange,
  localPickerDateFromUtcCalendarDate,
  localPickerRangeFromUtcCalendarRange,
  orderUtcCalendarRange,
  utcCalendarDateFromLocalPickerDate,
  utcDateFromYmd,
  utcMonthStartThroughToday,
  utcToday,
} from '@/lib/utils/overview-daily-summary';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input, filterToolbarSearchInputClassName } from '@/components/ui/input';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { XIcon } from '@/lib/icons';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import {
  COMPACT_MOBILE_ICON_CLASS,
  COMPACT_MOBILE_LABEL_CLASS,
} from '@/lib/compact-mobile-action';
import { cn } from '@/lib/utils';
import { filterGlyphClass } from '@/lib/filter-glyphs';
import { statusFilterIconClass } from '@/lib/status-filter-icon';
import {
  CLAIM_STATUS_FILTER_OPTIONS,
  type ClaimGroup,
} from '@/api/types/claims';
import type { ClaimsCurrencyView } from '@/app/claims/lib/claim-display';

const selectTriggerClass =
  'h-9 w-full border-border bg-background text-foreground sm:w-auto';

export function resetClaimsDateRangeToDefault(
  onCreatedFromChange: (v: string) => void,
  onCreatedToChange: (v: string) => void
) {
  onCreatedFromChange('');
  onCreatedToChange('');
}

function formatRangeButtonLabel(start: Date, end: Date): string {
  if (formatUtcYmd(start) === formatUtcYmd(end)) {
    return formatUtcCalendarLabel(start);
  }
  return `${formatUtcCalendarLabel(start)} – ${formatUtcCalendarLabel(end)}`;
}

function statusIconFor(value: string): React.ReactNode {
  const tone = statusFilterIconClass(value);
  const v = value.toLowerCase();
  if (v === 'pending') return <CircleDot className={cn('size-4 shrink-0', tone)} />;
  if (v === 'approved') return <CheckCircle2 className={cn('size-4 shrink-0', tone)} />;
  if (v === 'paid') return <Banknote className={cn('size-4 shrink-0', tone)} />;
  if (v === 'cancelled') return <Ban className={cn('size-4 shrink-0', tone)} />;
  if (v === 'declined' || v === 'rejected')
    return <XCircle className={cn('size-4 shrink-0', tone)} />;
  return <CircleDot className={cn('size-4 shrink-0', tone)} />;
}

export interface ClaimsFilterControlsProps {
  layout: 'row' | 'stack';
  statusFilter: string;
  onStatusChange: (v: string) => void;
  claimGroupUid: string;
  onClaimGroupChange: (v: string) => void;
  groups: ClaimGroup[];
  createdFrom: string;
  createdTo: string;
  onCreatedFromChange: (v: string) => void;
  onCreatedToChange: (v: string) => void;
  currencyView: ClaimsCurrencyView;
  onCurrencyViewChange: (v: ClaimsCurrencyView) => void;
  showUserFilter: boolean;
  userFilter: string;
  onUserFilterChange: (v: string) => void;
  users: ReportsFilterUserPickable[];
  branches: BranchListItem[];
  userSearchQuery?: string;
  onUserSearchQueryChange?: (query: string) => void;
  isUserSearchLoading?: boolean;
}

export function ClaimsFilterControls({
  layout,
  statusFilter,
  onStatusChange,
  claimGroupUid,
  onClaimGroupChange,
  groups,
  createdFrom,
  createdTo,
  onCreatedFromChange,
  onCreatedToChange,
  currencyView,
  onCurrencyViewChange,
  showUserFilter,
  userFilter,
  onUserFilterChange,
  users,
  branches,
  userSearchQuery,
  onUserSearchQueryChange,
  isUserSearchLoading = false,
}: ClaimsFilterControlsProps) {
  const { t } = useTranslation('screens');
  const row = layout === 'row';
  const statusTrigger = row
    ? 'h-9 min-w-0 w-[150px] shrink-0'
    : 'h-9 w-full min-w-0';
  const folderTrigger = row
    ? 'h-9 min-w-0 w-[170px] shrink-0'
    : 'h-9 w-full min-w-0';
  const userTrigger = row
    ? 'h-9 min-w-[140px] w-[200px] shrink-0 sm:min-w-[220px] sm:w-[220px]'
    : 'h-9 w-full min-w-0';
  const rangeBtnWidth = row
    ? 'h-9 min-w-[220px] shrink-0 justify-start text-left font-normal sm:min-w-[260px]'
    : 'h-9 w-full shrink-0 justify-start text-left font-normal';

  const hasRange = Boolean(createdFrom?.trim() && createdTo?.trim());
  const rangeStart = hasRange
    ? utcDateFromYmd(createdFrom.trim())
    : utcToday();
  const rangeEnd = hasRange ? utcDateFromYmd(createdTo.trim()) : utcToday();

  const [rangeOpen, setRangeOpen] = React.useState(false);
  const [draft, setDraft] = React.useState<DateRange | undefined>();
  const skipFinalizeRef = React.useRef(false);

  const finalizeDraftToParent = React.useCallback(() => {
    if (!draft?.from) {
      onCreatedFromChange('');
      onCreatedToChange('');
      return;
    }
    const to = draft.to ?? draft.from;
    const ordered = orderUtcCalendarRange(draft.from, to);
    onCreatedFromChange(formatUtcYmd(ordered.start));
    onCreatedToChange(formatUtcYmd(ordered.end));
  }, [draft, onCreatedFromChange, onCreatedToChange]);

  function closeRangeWithoutFinalize() {
    skipFinalizeRef.current = true;
    setRangeOpen(false);
  }

  function handlePopoverOpenChange(open: boolean) {
    if (open) {
      skipFinalizeRef.current = false;
      setDraft(
        hasRange ? { from: rangeStart, to: rangeEnd } : undefined
      );
      setRangeOpen(true);
      return;
    }
    if (skipFinalizeRef.current) {
      skipFinalizeRef.current = false;
      setRangeOpen(false);
      return;
    }
    finalizeDraftToParent();
    setRangeOpen(false);
  }

  function handleShortcutToday() {
    const t = utcToday();
    onCreatedFromChange(formatUtcYmd(t));
    onCreatedToChange(formatUtcYmd(t));
    closeRangeWithoutFinalize();
  }

  function handleShortcutThisMonth() {
    const { start, end } = utcMonthStartThroughToday();
    onCreatedFromChange(formatUtcYmd(start));
    onCreatedToChange(formatUtcYmd(end));
    closeRangeWithoutFinalize();
  }

  function handleShortcutWholeMonth() {
    const { from, to } = getUtcMonthRange(utcToday());
    onCreatedFromChange(from);
    onCreatedToChange(to);
    closeRangeWithoutFinalize();
  }

  function handleShortcutAllDates() {
    resetClaimsDateRangeToDefault(onCreatedFromChange, onCreatedToChange);
    closeRangeWithoutFinalize();
  }

  const statusPickerOptions = React.useMemo<SearchableOptionRow[]>(
    () =>
      CLAIM_STATUS_FILTER_OPTIONS.filter((o) => o.value !== 'all').map(
        (opt) => ({
          value: opt.value,
          label: t(opt.labelKey),
          icon: statusIconFor(opt.value),
        })
      ),
    [t]
  );

  const folderPickerOptions = React.useMemo<SearchableOptionRow[]>(
    () =>
      groups.map((g, index) => ({
        value: String(g.uid),
        label: g.title,
        icon: (
          <FolderOpen
            className={cn('size-4 shrink-0', filterGlyphClass(String(g.uid), 'category', index))}
          />
        ),
        searchExtra: `${g.title} ${g.uid}`,
      })),
    [groups]
  );

  const wrapClass = row
    ? 'flex flex-nowrap items-center gap-2'
    : 'flex w-full flex-col gap-4';

  return (
    <div className={wrapClass}>
      <div className={cn('flex items-center gap-0', !row && 'w-full min-w-0')}>
        <Popover open={rangeOpen} onOpenChange={handlePopoverOpenChange}>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="outline"
              className={cn(rangeBtnWidth, reportsFilterSelectTriggerClass)}
            >
              <CalendarIcon className="mr-2 size-4 shrink-0 text-muted-foreground" />
              {hasRange
                ? formatRangeButtonLabel(rangeStart, rangeEnd)
                : t('actions.allDates')}
            </Button>
          </PopoverTrigger>
          <PopoverContent
            className={cn(
              'w-[95vw] max-w-lg p-0 sm:w-auto',
              reportsFilterPortalHighZ
            )}
            align="center"
          >
            <Calendar
              mode="range"
              selected={localPickerRangeFromUtcCalendarRange(draft)}
              defaultMonth={localPickerDateFromUtcCalendarDate(
                draft?.from ?? (hasRange ? rangeStart : utcToday())
              )}
              onSelect={(r) => {
                if (!r) {
                  setDraft(undefined);
                  return;
                }
                setDraft({
                  from: r.from
                    ? utcCalendarDateFromLocalPickerDate(r.from)
                    : undefined,
                  to: r.to ? utcCalendarDateFromLocalPickerDate(r.to) : undefined,
                });
              }}
              initialFocus
              numberOfMonths={2}
            />
            <div className="flex flex-wrap justify-between gap-2 border-t px-2 py-2">
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleShortcutAllDates}
                >
                  {t('actions.allDates')}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleShortcutToday}
                >
                  {t('actions.todayUtc')}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleShortcutThisMonth}
                >
                  {t('actions.thisMonthUtc')}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleShortcutWholeMonth}
                >
                  {t('actions.wholeMonthUtc')}
                </Button>
              </div>
              <Button
                type="button"
                size="sm"
                className={cn(
                  'bg-violet-600 text-white shadow-sm border-transparent',
                  'hover:bg-violet-700 hover:text-white',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2'
                )}
                onClick={() => handlePopoverOpenChange(false)}
              >
                {t('actions.done')}
              </Button>
            </div>
          </PopoverContent>
        </Popover>
        {hasRange ? (
          <button
            type="button"
            onClick={() =>
              resetClaimsDateRangeToDefault(onCreatedFromChange, onCreatedToChange)
            }
            className="ml-0.5 shrink-0 rounded p-0.5 text-red-600 hover:bg-red-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label={t('claims.resetDate')}
          >
            <XIcon className="size-4 text-red-600" />
          </button>
        ) : null}
      </div>
      <div className={cn('flex items-center gap-1 min-w-0', !row && 'w-full')}>
        <SearchableOptionListPicker
          selectedValue={statusFilter}
          onValueChange={onStatusChange}
          options={statusPickerOptions}
          allOptionValue="all"
          placeholderLabelWhenAll={t('actions.allStatuses')}
          searchPlaceholder={t('claims.searchStatus')}
          emptyMessage={t('actions.noStatusFound')}
          triggerIcon={<LayoutGrid className="size-4 shrink-0" />}
          triggerClassName={statusTrigger}
        />
        {statusFilter !== 'all' ? (
          <button
            type="button"
            onClick={() => onStatusChange('all')}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded p-0.5 hover:bg-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-ring [&_svg]:pointer-events-auto"
            aria-label={t('actions.clearStatusFilter')}
          >
            <XIcon className="size-4 text-muted-foreground" />
          </button>
        ) : null}
      </div>

      <div className={cn('flex items-center gap-1 min-w-0', !row && 'w-full')}>
        <SearchableOptionListPicker
          selectedValue={claimGroupUid}
          onValueChange={onClaimGroupChange}
          options={folderPickerOptions}
          allOptionValue="all"
          placeholderLabelWhenAll={t('claims.allFolders')}
          searchPlaceholder={t('claims.searchFolders')}
          emptyMessage={t('claims.noFolderFound')}
          triggerIcon={<FolderOpen className="size-4 shrink-0" />}
          triggerClassName={folderTrigger}
        />
        {claimGroupUid !== 'all' ? (
          <button
            type="button"
            onClick={() => onClaimGroupChange('all')}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded p-0.5 hover:bg-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-ring [&_svg]:pointer-events-auto"
            aria-label={t('claims.clearFolder')}
          >
            <XIcon className="size-4 text-muted-foreground" />
          </button>
        ) : null}
      </div>

      {showUserFilter ? (
        <div className={cn('flex items-center gap-1 min-w-0', !row && 'w-full')}>
          <SearchableUserPicker
            users={users}
            branches={branches}
            selectedUid={userFilter === '' ? 'all' : userFilter}
            onUidChange={onUserFilterChange}
            triggerClassName={userTrigger}
            allOptionLabel={t('claims.allUsers')}
            searchPlaceholder={t('actions.searchUsers')}
            emptyMessage={t('claims.noUser')}
            searchQuery={userSearchQuery}
            onSearchQueryChange={onUserSearchQueryChange}
            isSearchLoading={isUserSearchLoading}
          />
          {userFilter !== 'all' && userFilter !== '' ? (
            <button
              type="button"
              onClick={() => onUserFilterChange('all')}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded p-0.5 hover:bg-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-ring [&_svg]:pointer-events-auto"
              aria-label={t('claims.clearUser')}
            >
              <XIcon className="size-4 text-muted-foreground" />
            </button>
          ) : null}
        </div>
      ) : null}

      <ToggleGroup
        type="single"
        value={currencyView}
        onValueChange={(value) => {
          if (value === 'original' || value === 'zar') {
            onCurrencyViewChange(value);
          }
        }}
        variant="outline"
        size="sm"
        className={cn(row ? 'shrink-0' : 'w-full')}
        aria-label={t('claims.amountCurrency')}
      >
        <ToggleGroupItem value="original" className="px-3">
          {t('claims.original')}
        </ToggleGroupItem>
        <ToggleGroupItem value="zar" className="px-3">
          {t('claims.zar')}
        </ToggleGroupItem>
      </ToggleGroup>
    </div>
  );
}

export type ClaimsPageViewMode = 'grid' | 'list';

export function ClaimsFiltersBar({
  searchInput,
  onSearchChange,
  statusFilter,
  onStatusChange,
  createdFrom,
  createdTo,
  onCreatedFromChange,
  onCreatedToChange,
  groups,
  claimGroupUid,
  onClaimGroupChange,
  currencyView,
  onCurrencyViewChange,
  showUserFilter,
  userFilter,
  onUserFilterChange,
  users,
  branches,
  userSearchQuery,
  onUserSearchQueryChange,
  isUserSearchLoading,
  viewMode,
  onViewModeChange,
  actions,
}: {
  searchInput: string;
  onSearchChange: (v: string) => void;
  statusFilter: string;
  onStatusChange: (v: string) => void;
  createdFrom: string;
  createdTo: string;
  onCreatedFromChange: (v: string) => void;
  onCreatedToChange: (v: string) => void;
  groups: ClaimGroup[];
  claimGroupUid: string;
  onClaimGroupChange: (v: string) => void;
  currencyView: ClaimsCurrencyView;
  onCurrencyViewChange: (v: ClaimsCurrencyView) => void;
  showUserFilter: boolean;
  userFilter: string;
  onUserFilterChange: (v: string) => void;
  users: ReportsFilterUserPickable[];
  branches: BranchListItem[];
  userSearchQuery?: string;
  onUserSearchQueryChange?: (query: string) => void;
  isUserSearchLoading?: boolean;
  viewMode: ClaimsPageViewMode;
  onViewModeChange: (mode: ClaimsPageViewMode) => void;
  actions?: React.ReactNode;
}) {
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

  function resetAll() {
    onSearchChange('');
    onStatusChange('all');
    resetClaimsDateRangeToDefault(onCreatedFromChange, onCreatedToChange);
    onClaimGroupChange('all');
    onUserFilterChange('all');
  }

  function renderViewToggle() {
    return (
      <ToggleGroup
        type="single"
        value={viewMode}
        onValueChange={(value) => {
          if (value === 'grid' || value === 'list') onViewModeChange(value);
        }}
        variant="outline"
        size="sm"
        className="shrink-0"
        aria-label={t('claims.layout')}
      >
        <ToggleGroupItem value="grid" aria-label={t('claims.folderGrid')} className="px-2.5">
          <FolderOpen className="size-4" />
        </ToggleGroupItem>
        <ToggleGroupItem value="list" aria-label={t('claims.userList')} className="px-2.5">
          <List className="size-4" />
        </ToggleGroupItem>
      </ToggleGroup>
    );
  }

  function renderSearchField() {
    return (
      <div className="relative min-w-0 flex-1 md:w-56 md:max-w-[16rem] md:flex-none">
        <Input
          placeholder={t('claims.search')}
          value={searchInput}
          onChange={(e) => onSearchChange(e.target.value)}
          className={cn(filterToolbarSearchInputClassName, searchInput && 'pr-8')}
        />
        {searchInput ? (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:bg-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label={t('actions.clearSearch')}
          >
            <XIcon className="size-4" />
          </button>
        ) : null}
      </div>
    );
  }

  const filterProps: ClaimsFilterControlsProps = {
    layout: 'row',
    statusFilter,
    onStatusChange,
    claimGroupUid,
    onClaimGroupChange,
    groups,
    createdFrom,
    createdTo,
    onCreatedFromChange,
    onCreatedToChange,
    currencyView,
    onCurrencyViewChange,
    showUserFilter,
    userFilter,
    onUserFilterChange,
    users,
    branches,
    userSearchQuery,
    onUserSearchQueryChange,
    isUserSearchLoading,
  };

  return (
    <div
      className="mb-4 flex shrink-0 flex-col gap-3"
      data-tour="claims-toolbar"
    >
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
        {renderViewToggle()}
        {renderSearchField()}
        {actions}
      </div>

      <Dialog open={filtersDialogOpen} onOpenChange={setFiltersDialogOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto md:max-w-md">
          <DialogHeader>
            <DialogTitle>{t('actions.filters')}</DialogTitle>
            <DialogDescription>{t('claims.filtersDescription')}</DialogDescription>
          </DialogHeader>
          <ClaimsFilterControls {...filterProps} layout="stack" />
          <div className="pt-2">
            <Button
              type="button"
              variant="outline"
              className="h-9 w-full"
              onClick={() => {
                resetAll();
                setFiltersDialogOpen(false);
              }}
            >
              {t('actions.resetFilters')}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <div className="hidden min-w-0 items-center justify-between gap-3 md:flex">
        <div className="min-w-0 flex-1 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
          <div className="flex w-max max-w-full flex-nowrap items-center gap-2">
            <ClaimsFilterControls {...filterProps} layout="row" />
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-9 shrink-0"
              onClick={resetAll}
            >
              {t('actions.resetFilters')}
            </Button>
          </div>
        </div>
        <div className="flex shrink-0 flex-nowrap items-center gap-2">
          {renderViewToggle()}
          {renderSearchField()}
          {actions}
        </div>
      </div>
    </div>
  );
}
