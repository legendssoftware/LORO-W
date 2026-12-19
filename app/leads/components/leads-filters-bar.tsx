'use client';

import { useTranslation } from 'react-i18next';
import * as React from 'react';
import type { DateRange } from 'react-day-picker';
import {
  CalendarIcon,
  CopyMinus,
  Filter,
  LayoutGrid,
  MapPin,
  Upload as UploadIcon,
  UserRound,
  Users,
} from 'lucide-react';
import type { UserListItem } from '@/api/endpoints/user';
import type { BranchListItem } from '@/api/types/branch';
import {
  SearchableOptionListPicker,
  SearchableUserPicker,
  reportsFilterPortalHighZ,
  reportsFilterSelectTriggerClass,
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
import { Calendar } from '@/components/ui/calendar';
import { XIcon } from '@/lib/icons';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  LEAD_STATUS_OPTIONS_WITH_ALL,
  LEAD_SOURCE_OPTIONS_WITH_ALL,
  LEAD_TEMPERATURE_OPTIONS_WITH_ALL,
  LEAD_PRIORITY_OPTIONS,
} from '@/lib/lead-form-utils';
import { LEAD_ENTRY_TYPE_FILTER_OPTIONS } from '@/lib/leads-scope';
import {
  COMPACT_MOBILE_ICON_CLASS,
  COMPACT_MOBILE_LABEL_CLASS,
} from '@/lib/compact-mobile-action';
import { cn } from '@/lib/utils';
import { filterGlyphClass } from '@/lib/filter-glyphs';
import { statusFilterIconClass } from '@/lib/status-filter-icon';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';

const selectTriggerClass =
  'h-9 border-border bg-background text-foreground sm:w-auto';

export interface LeadsFilterControlsProps {
  layout: 'row' | 'stack';
  listScope: 'me' | 'all';
  users: UserListItem[];
  branches: BranchListItem[];
  startDate: Date;
  endDate: Date;
  useAllTime: boolean;
  selectedStatus: string;
  selectedSource: string;
  selectedEntryType: string;
  selectedTemperature: string;
  selectedPriority: string;
  selectedUserId: string;
  unassignedOnly: boolean;
  dateRangePopoverOpen: boolean;
  onDateRangePopoverOpenChange: (open: boolean) => void;
  onRangeChange: (range: { start: Date; end: Date }) => void;
  onSetUseAllTime: (v: boolean) => void;
  onResetDateRange: () => void;
  onSelectedStatusChange: (v: string) => void;
  onSelectedSourceChange: (v: string) => void;
  onSelectedEntryTypeChange: (v: string) => void;
  onSelectedTemperatureChange: (v: string) => void;
  onSelectedPriorityChange: (v: string) => void;
  onSelectedUserIdChange: (v: string) => void;
  onUnassignedOnlyChange: (v: boolean) => void;
  /** Unassigned pool is organisation-wide. Hidden for team viewers. */
  allowUnassigned?: boolean;
  /** Controlled user-picker search (server-backed when parent wires useSearchableUsersList). */
  userSearchQuery?: string;
  onUserSearchQueryChange?: (query: string) => void;
  isUserSearchLoading?: boolean;
}

export function LeadsFilterControls({
  layout,
  listScope,
  users,
  branches,
  startDate,
  endDate,
  useAllTime,
  selectedStatus,
  selectedSource,
  selectedEntryType,
  selectedTemperature,
  selectedPriority,
  selectedUserId,
  unassignedOnly,
  dateRangePopoverOpen,
  onDateRangePopoverOpenChange,
  onRangeChange,
  onSetUseAllTime,
  onResetDateRange,
  onSelectedStatusChange,
  onSelectedSourceChange,
  onSelectedEntryTypeChange,
  onSelectedTemperatureChange,
  onSelectedPriorityChange,
  onSelectedUserIdChange,
  onUnassignedOnlyChange,
  allowUnassigned = true,
  userSearchQuery,
  onUserSearchQueryChange,
  isUserSearchLoading = false,
}: LeadsFilterControlsProps) {
  const { t } = useTranslation('screens');
  const row = layout === 'row';

  const statusVal = selectedStatus === '' ? 'all' : selectedStatus;
  const sourceVal = selectedSource === '' ? 'all' : selectedSource;
  const entryTypeVal = selectedEntryType === '' ? 'all' : selectedEntryType;
  const temperatureVal = selectedTemperature === '' ? 'all' : selectedTemperature;
  const priorityVal = selectedPriority === '' ? 'all' : selectedPriority;

  const SourceAllIconOption = LEAD_SOURCE_OPTIONS_WITH_ALL[0]?.icon;

  const smallTrigger = row
    ? 'h-9 min-w-[100px] w-[128px] shrink-0'
    : 'h-9 w-full min-w-0';
  const ownerTrigger = row
    ? 'h-9 min-w-[140px] w-[200px] shrink-0 sm:min-w-[220px] sm:w-[220px]'
    : 'h-9 w-full min-w-0';

  const rangeBtnBase = row
    ? 'h-9 min-w-[220px] shrink-0 justify-start text-left font-normal sm:min-w-[260px]'
    : 'h-9 w-full shrink-0 justify-start text-left font-normal';

  const wrapClass = row
    ? 'flex flex-nowrap items-center gap-2'
    : 'flex w-full flex-col gap-4';

  const [draft, setDraft] = React.useState<DateRange | undefined>({
    from: startDate,
    to: endDate,
  });

  const skipApplyOnCloseRef = React.useRef(false);

  const mtd = utcMonthStartThroughToday();
  const isDefaultRange =
    !useAllTime &&
    formatUtcYmd(startDate) === formatUtcYmd(mtd.start) &&
    formatUtcYmd(endDate) === formatUtcYmd(mtd.end);

  function handleDatePopoverOpenChange(open: boolean) {
    if (open) {
      skipApplyOnCloseRef.current = false;
      setDraft({ from: startDate, to: endDate });
      onDateRangePopoverOpenChange(true);
      return;
    }
    if (!skipApplyOnCloseRef.current && !useAllTime) {
      const from = draft?.from ?? startDate;
      const to = draft?.to ?? draft?.from ?? endDate;
      onRangeChange(orderUtcCalendarRange(from, to));
    }
    skipApplyOnCloseRef.current = false;
    onDateRangePopoverOpenChange(false);
  }

  const statusPickerOptions = React.useMemo<SearchableOptionRow[]>(
    () =>
      LEAD_STATUS_OPTIONS_WITH_ALL.filter((o) => o.value !== 'all').map((opt) => {
        const Icon = opt.icon;
        return {
          value: opt.value,
          label: t(opt.labelKey),
          icon: (
            <Icon
              className={cn('size-4 shrink-0', statusFilterIconClass(opt.value))}
              size={16}
            />
          ),
        };
      }),
    [t]
  );

  const sourcePickerOptions = React.useMemo<SearchableOptionRow[]>(
    () =>
      LEAD_SOURCE_OPTIONS_WITH_ALL.filter((o) => o.value !== 'all').map((opt) => {
        const Icon = opt.icon;
        return {
          value: opt.value,
          label: t(opt.labelKey),
          icon: <Icon className={cn('size-4 shrink-0', filterGlyphClass(opt.value, 'lead'))} size={16} />,
        };
      }),
    [t]
  );

  const entryTypePickerOptions = React.useMemo<SearchableOptionRow[]>(
    () =>
      LEAD_ENTRY_TYPE_FILTER_OPTIONS.filter((o) => o.value !== 'all').map((opt) => ({
        value: opt.value,
        label: opt.label,
        icon:
          opt.value === 'import' ? (
            <UploadIcon className={cn('size-4 shrink-0', filterGlyphClass(opt.value, 'lead'))} aria-hidden />
          ) : (
            <UserRound className={cn('size-4 shrink-0', filterGlyphClass(opt.value, 'lead'))} aria-hidden />
          ),
      })),
    []
  );

  const temperaturePickerOptions = React.useMemo<SearchableOptionRow[]>(
    () =>
      LEAD_TEMPERATURE_OPTIONS_WITH_ALL.filter((o) => o.value !== 'all').map((opt) => {
        const Icon = opt.icon;
        return {
          value: opt.value,
          label: t(opt.labelKey),
          icon: <Icon className={cn('size-4 shrink-0', filterGlyphClass(opt.value, 'lead'))} size={16} />,
        };
      }),
    [t]
  );

  const priorityPickerOptions = React.useMemo<SearchableOptionRow[]>(
    () =>
      LEAD_PRIORITY_OPTIONS.map((opt) => {
        const Icon = opt.icon;
        return {
          value: opt.value,
          label: t(opt.labelKey),
          icon: <Icon className={cn('size-4 shrink-0', filterGlyphClass(opt.value, 'lead'))} size={16} />,
        };
      }),
    [t]
  );

  const rangeLabel = useAllTime
    ? 'All time'
    : formatUtcYmd(startDate) === formatUtcYmd(endDate)
      ? formatUtcCalendarLabel(startDate)
      : `${formatUtcCalendarLabel(startDate)} – ${formatUtcCalendarLabel(endDate)}`;

  const handleShortcutToday = React.useCallback(() => {
    skipApplyOnCloseRef.current = true;
    const t = utcToday();
    onSetUseAllTime(false);
    onRangeChange({ start: t, end: t });
    onDateRangePopoverOpenChange(false);
  }, [onSetUseAllTime, onRangeChange, onDateRangePopoverOpenChange]);

  const handleShortcutThisMonth = React.useCallback(() => {
    skipApplyOnCloseRef.current = true;
    const { start, end } = utcMonthStartThroughToday();
    onSetUseAllTime(false);
    onRangeChange({ start, end });
    onDateRangePopoverOpenChange(false);
  }, [onSetUseAllTime, onRangeChange, onDateRangePopoverOpenChange]);

  const handleShortcutWholeMonth = React.useCallback(() => {
    skipApplyOnCloseRef.current = true;
    const { from, to } = getUtcMonthRange(utcToday());
    onSetUseAllTime(false);
    onRangeChange({
      start: utcDateFromYmd(from),
      end: utcDateFromYmd(to),
    });
    onDateRangePopoverOpenChange(false);
  }, [onSetUseAllTime, onRangeChange, onDateRangePopoverOpenChange]);

  return (
    <div className={wrapClass}>
      <div className={cn('flex items-center gap-0', !row && 'w-full min-w-0')}>
        <Popover
          open={dateRangePopoverOpen}
          onOpenChange={handleDatePopoverOpenChange}
        >
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="outline"
              className={cn(reportsFilterSelectTriggerClass, rangeBtnBase)}
            >
              <CalendarIcon className="mr-2 size-4 shrink-0 text-muted-foreground" />
              {rangeLabel}
            </Button>
          </PopoverTrigger>
          <PopoverContent
            className={cn(
              'w-[95vw] max-w-lg p-0 sm:w-auto',
              reportsFilterPortalHighZ
            )}
            align="center"
          >
            <div className="flex flex-col gap-3 border-b p-2">
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant={useAllTime ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => onSetUseAllTime(true)}
                >
                  {t('actions.allTime')}
                </Button>
                <span className="text-xs text-muted-foreground">{t('actions.pickUtcRange')}</span>
              </div>
            </div>
            <Calendar
              mode="range"
              selected={localPickerRangeFromUtcCalendarRange(draft)}
              defaultMonth={localPickerDateFromUtcCalendarDate(draft?.from ?? startDate)}
              disabled={useAllTime}
              onSelect={(r) => {
                if (useAllTime) return;
                if (!r) {
                  setDraft(undefined);
                  return;
                }
                onSetUseAllTime(false);
                setDraft({
                  from: r.from
                    ? utcCalendarDateFromLocalPickerDate(r.from)
                    : undefined,
                  to: r.to
                    ? utcCalendarDateFromLocalPickerDate(r.to)
                    : undefined,
                });
              }}
              initialFocus
              numberOfMonths={layout === 'stack' ? 1 : 2}
            />
            <div className="flex flex-wrap justify-between gap-2 border-t px-2 py-2">
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={useAllTime}
                  onClick={handleShortcutToday}
                >
                  {t('actions.todayUtc')}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={useAllTime}
                  onClick={handleShortcutThisMonth}
                >
                  {t('actions.thisMonthUtc')}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={useAllTime}
                  onClick={handleShortcutWholeMonth}
                >
                  {t('actions.wholeMonthUtc')}
                </Button>
              </div>
              <Button
                type="button"
                size="sm"
                disabled={useAllTime}
                className={cn(
                  'bg-violet-600 text-white shadow-sm border-transparent',
                  'hover:bg-violet-700 hover:text-white',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2',
                  useAllTime && 'pointer-events-none opacity-50'
                )}
                onClick={() => handleDatePopoverOpenChange(false)}
              >
                {t('actions.done')}
              </Button>
            </div>
          </PopoverContent>
        </Popover>
        {useAllTime || !isDefaultRange ? (
          <span
            role="button"
            tabIndex={0}
            onClick={(e) => {
              e.stopPropagation();
              onResetDateRange();
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onResetDateRange();
              }
            }}
            className="ml-0.5 shrink-0 cursor-pointer rounded p-0.5 text-red-600 hover:bg-red-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label={t('actions.resetDefaultRange')}
          >
            <XIcon className="size-4 text-red-600" />
          </span>
        ) : null}
      </div>

      <SearchableOptionListPicker
        selectedValue={statusVal}
        onValueChange={onSelectedStatusChange}
        options={statusPickerOptions}
        placeholderLabelWhenAll={t('actions.allStatuses')}
        searchPlaceholder="Search statuses…"
        emptyMessage={t('actions.noStatusFound')}
        triggerIcon={<LayoutGrid className="size-4 shrink-0" />}
        triggerClassName={smallTrigger}
      />

      <SearchableOptionListPicker
        selectedValue={sourceVal}
        onValueChange={onSelectedSourceChange}
        options={sourcePickerOptions}
        placeholderLabelWhenAll={t('leads.allSources')}
        searchPlaceholder="Search sources…"
        emptyMessage={t('leads.noSource')}
        triggerIcon={
          SourceAllIconOption ? (
            <SourceAllIconOption
              className="size-4 shrink-0"
              size={16}
            />
          ) : null
        }
        triggerClassName={smallTrigger}
      />

      <SearchableOptionListPicker
        selectedValue={entryTypeVal}
        onValueChange={onSelectedEntryTypeChange}
        options={entryTypePickerOptions}
        placeholderLabelWhenAll={t('leads.allOrigins')}
        searchPlaceholder="Search origins…"
        emptyMessage={t('leads.noOrigin')}
        triggerIcon={<UserRound className="size-4 shrink-0" aria-hidden />}
        triggerClassName={smallTrigger}
      />

      <SearchableOptionListPicker
        selectedValue={temperatureVal}
        onValueChange={onSelectedTemperatureChange}
        options={temperaturePickerOptions}
        placeholderLabelWhenAll={t('leads.allTemperatures')}
        searchPlaceholder="Search temperatures…"
        emptyMessage={t('leads.noTemperature')}
        triggerIcon={<LayoutGrid className="size-4 shrink-0" />}
        triggerClassName={smallTrigger}
      />

      <SearchableOptionListPicker
        selectedValue={priorityVal}
        onValueChange={onSelectedPriorityChange}
        options={priorityPickerOptions}
        placeholderLabelWhenAll={t('leads.allPriorities')}
        searchPlaceholder="Search priorities…"
        emptyMessage={t('leads.noPriority')}
        triggerIcon={<LayoutGrid className="size-4 shrink-0" />}
        triggerClassName={smallTrigger}
      />

      {listScope === 'all' && !unassignedOnly ? (
        <SearchableUserPicker
          users={users}
          branches={branches}
          selectedUid={selectedUserId === '' ? 'all' : selectedUserId}
          onUidChange={onSelectedUserIdChange}
          triggerClassName={ownerTrigger}
          searchQuery={userSearchQuery}
          onSearchQueryChange={onUserSearchQueryChange}
          isSearchLoading={isUserSearchLoading}
        />
      ) : null}

      {allowUnassigned ? (
      <Button
        type="button"
        variant={unassignedOnly ? 'default' : 'outline'}
        className={cn(
          row ? 'h-9 shrink-0 px-3' : 'h-9 w-full',
          unassignedOnly &&
            'border-transparent bg-violet-600 text-white hover:bg-violet-700 hover:text-white'
        )}
        onClick={() => onUnassignedOnlyChange(!unassignedOnly)}
        aria-pressed={unassignedOnly}
      >
        <Users className="mr-2 size-4 shrink-0" aria-hidden />
        {t('leads.unassignedFilter')}
      </Button>
      ) : null}
    </div>
  );
}

export interface LeadsFiltersBarProps extends Omit<LeadsFilterControlsProps, 'layout'> {
  searchInput: string;
  onSearchChange: (value: string) => void;
  canDedupe: boolean;
  dedupePending: boolean;
  onImportClick: () => void;
  onImportApifyClick: () => void;
  onDedupeClick: () => void;
  actions?: React.ReactNode;
}

export function LeadsFiltersBar({
  searchInput,
  onSearchChange,
  canDedupe,
  dedupePending,
  onImportClick,
  onImportApifyClick,
  onDedupeClick,
  actions,
  ...filterProps
}: LeadsFiltersBarProps) {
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

  function renderSearchField() {
    return (
      <div className="relative min-w-0 flex-1 md:w-56 md:max-w-[16rem] md:flex-none">
        <Input
          placeholder={t('leads.searchLeads')}
          value={searchInput}
          onChange={(e) => onSearchChange(e.target.value)}
          className={cn(
            filterToolbarSearchInputClassName,
            searchInput && 'pr-8'
          )}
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

  const actionButtons = (
    <>
      <DropdownMenu>
        <Tooltip>
          <TooltipTrigger asChild>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="size-9 shrink-0 border-border bg-background text-foreground hover:bg-accent"
                aria-label={t('leads.importLeads')}
                data-tour="leads-import"
              >
                <UploadIcon className="size-4" />
              </Button>
            </DropdownMenuTrigger>
          </TooltipTrigger>
          <TooltipContent>{t('leads.importLeads')}</TooltipContent>
        </Tooltip>
        <DropdownMenuContent align="end" className={reportsFilterPortalHighZ}>
          <DropdownMenuItem onSelect={() => onImportClick()}>
            <UploadIcon className="size-4" aria-hidden />
            {t('leads.fromSpreadsheet')}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => onImportApifyClick()}>
            <MapPin className="size-4" aria-hidden />
            {t('leads.fromGoogleMaps')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {canDedupe ? (
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="size-9 shrink-0 border-red-200 bg-background text-red-600 hover:border-red-300 hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/40"
              onClick={onDedupeClick}
              disabled={dedupePending}
              aria-label={t('leads.dedupeLeads')}
            >
              <CopyMinus className="size-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            {t('leads.dedupeTooltip')}
          </TooltipContent>
        </Tooltip>
      ) : null}
    </>
  );

  return (
    <div className="mb-4 flex shrink-0 flex-col gap-3" data-tour="leads-toolbar">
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
        {renderSearchField()}
        {actionButtons}
        {actions}
      </div>

      <Dialog open={filtersDialogOpen} onOpenChange={setFiltersDialogOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto md:max-w-md">
          <DialogHeader>
            <DialogTitle>{t('actions.filters')}</DialogTitle>
            <DialogDescription>{t('leads.filtersDescription')}</DialogDescription>
          </DialogHeader>
          <LeadsFilterControls {...filterProps} layout="stack" />
        </DialogContent>
      </Dialog>

      <div className="hidden md:flex w-full min-w-0 items-center justify-between gap-3">
        <div className="min-w-0 flex-1 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
          <div className="flex w-max max-w-full flex-nowrap items-center gap-2">
            <LeadsFilterControls {...filterProps} layout="row" />
          </div>
        </div>
        <div className="flex shrink-0 flex-nowrap items-center gap-2">
          {renderSearchField()}
          {actionButtons}
          {actions}
        </div>
      </div>
    </div>
  );
}
