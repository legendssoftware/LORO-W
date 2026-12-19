'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { DateRange } from 'react-day-picker';
import { CalendarIcon, Filter, LayoutGrid } from 'lucide-react';
import { filterGlyphNode } from '@/lib/filter-glyphs';
import type { BranchListItem } from '@/api/types/branch';
import type { TranscriptStatus } from '@/api/types/calls';
import {
  SearchableBranchPicker,
  SearchableOptionListPicker,
  reportsFilterPortalHighZ,
  reportsFilterSelectTriggerClass,
  type SearchableOptionRow,
} from '@/components/filters/searchable-filter-comboboxes';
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
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { XIcon } from '@/lib/icons';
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
import {
  COMPACT_MOBILE_ICON_CLASS,
  COMPACT_MOBILE_LABEL_CLASS,
} from '@/lib/compact-mobile-action';
import { cn } from '@/lib/utils';
import { statusFilterIconClass } from '@/lib/status-filter-icon';
import { TRANSCRIPT_STATUS_FILTER_OPTIONS, transcriptStatusIcon } from '../call-display';
import { useTranslation } from 'react-i18next';

const selectTriggerClass = 'h-9 w-full border-border bg-background text-foreground sm:w-auto';

export type CallsDirectionFilter = 'all' | 'inbound' | 'outbound';
export type CallsStatusFilter = 'all' | TranscriptStatus;

export interface CallsFiltersBarProps {
  searchInput: string;
  onSearchInputChange: (value: string) => void;
  statusFilter: CallsStatusFilter;
  onStatusFilterChange: (value: CallsStatusFilter) => void;
  directionFilter: CallsDirectionFilter;
  onDirectionFilterChange: (value: CallsDirectionFilter) => void;
  selectedBranchId: string;
  onBranchIdChange: (value: string) => void;
  branches: BranchListItem[];
  startDate: Date;
  endDate: Date;
  useAllTime: boolean;
  onRangeChange: (range: { start: Date; end: Date }) => void;
  onUseAllTimeChange: (value: boolean) => void;
  onResetDateRange: () => void;
  actions?: ReactNode;
}

function CallsDateRangePicker({
  layout,
  startDate,
  endDate,
  useAllTime,
  onRangeChange,
  onUseAllTimeChange,
  onResetDateRange,
}: {
  layout: 'row' | 'stack';
  startDate: Date;
  endDate: Date;
  useAllTime: boolean;
  onRangeChange: (range: { start: Date; end: Date }) => void;
  onUseAllTimeChange: (value: boolean) => void;
  onResetDateRange: () => void;
}) {
  const { t } = useTranslation('screens');
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<DateRange | undefined>({
    from: startDate,
    to: endDate,
  });
  const skipApplyOnCloseRef = useRef(false);

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (nextOpen) {
        skipApplyOnCloseRef.current = false;
        setDraft({ from: startDate, to: endDate });
        setOpen(true);
        return;
      }
      if (!skipApplyOnCloseRef.current && !useAllTime) {
        const from = draft?.from ?? startDate;
        const to = draft?.to ?? draft?.from ?? endDate;
        const ordered = orderUtcCalendarRange(from, to);
        onRangeChange({ start: ordered.start, end: ordered.end });
        onUseAllTimeChange(false);
      }
      skipApplyOnCloseRef.current = false;
      setOpen(false);
    },
    [draft, useAllTime, startDate, endDate, onRangeChange, onUseAllTimeChange],
  );

  const mtd = utcMonthStartThroughToday();
  const isDefaultRange =
    !useAllTime &&
    formatUtcYmd(startDate) === formatUtcYmd(mtd.start) &&
    formatUtcYmd(endDate) === formatUtcYmd(mtd.end);

  const rangeLabel = useAllTime
    ? t('actions.allTime')
    : formatUtcYmd(startDate) === formatUtcYmd(endDate)
      ? formatUtcCalendarLabel(startDate)
      : `${formatUtcCalendarLabel(startDate)} – ${formatUtcCalendarLabel(endDate)}`;

  const shortcutToday = useCallback(() => {
    skipApplyOnCloseRef.current = true;
    const t = utcToday();
    onUseAllTimeChange(false);
    onRangeChange({ start: t, end: t });
    setOpen(false);
  }, [onUseAllTimeChange, onRangeChange]);

  const shortcutThisMonth = useCallback(() => {
    skipApplyOnCloseRef.current = true;
    const { start, end } = utcMonthStartThroughToday();
    onUseAllTimeChange(false);
    onRangeChange({ start, end });
    setOpen(false);
  }, [onUseAllTimeChange, onRangeChange]);

  const shortcutWholeMonth = useCallback(() => {
    skipApplyOnCloseRef.current = true;
    const { from, to } = getUtcMonthRange(utcToday());
    onUseAllTimeChange(false);
    onRangeChange({ start: utcDateFromYmd(from), end: utcDateFromYmd(to) });
    setOpen(false);
  }, [onUseAllTimeChange, onRangeChange]);

  const triggerClass =
    layout === 'row'
      ? 'h-9 min-w-[220px] shrink-0 justify-start text-left font-normal sm:min-w-[260px]'
      : 'h-9 w-full min-w-0 justify-start text-left font-normal';

  return (
    <div className={cn('flex items-center gap-0', layout === 'stack' && 'w-full')}>
      <Popover open={open} onOpenChange={handleOpenChange}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            className={cn(reportsFilterSelectTriggerClass, triggerClass)}
          >
            <CalendarIcon className="mr-2 size-4 shrink-0 text-muted-foreground" />
            {rangeLabel}
          </Button>
        </PopoverTrigger>
        <PopoverContent
          className={cn('w-[95vw] max-w-lg p-0 sm:w-auto', reportsFilterPortalHighZ)}
          align="center"
        >
          <div className="flex flex-col gap-3 border-b p-2">
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant={useAllTime ? 'default' : 'outline'}
                size="sm"
                onClick={() => onUseAllTimeChange(true)}
              >
                {t('actions.allTime')}
              </Button>
              <span className="text-xs text-muted-foreground">or pick a UTC range below</span>
            </div>
          </div>
          <Calendar
            mode="range"
            selected={localPickerRangeFromUtcCalendarRange(draft)}
            defaultMonth={localPickerDateFromUtcCalendarDate(draft?.from ?? startDate)}
            disabled={useAllTime}
            onSelect={(range) => {
              if (useAllTime) return;
              if (!range) {
                setDraft(undefined);
                return;
              }
              onUseAllTimeChange(false);
              setDraft({
                from: range.from ? utcCalendarDateFromLocalPickerDate(range.from) : undefined,
                to: range.to ? utcCalendarDateFromLocalPickerDate(range.to) : undefined,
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
                disabled={useAllTime}
                onClick={shortcutToday}
              >
                {t('actions.todayUtc')}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={useAllTime}
                onClick={shortcutThisMonth}
              >
                {t('actions.thisMonthUtc')}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={useAllTime}
                onClick={shortcutWholeMonth}
              >
                {t('actions.wholeMonthUtc')}
              </Button>
            </div>
            <Button
              type="button"
              size="sm"
              disabled={useAllTime}
              className={cn(
                'border-transparent bg-violet-600 text-white shadow-sm',
                'hover:bg-violet-700 hover:text-white',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2',
                useAllTime && 'pointer-events-none opacity-50',
              )}
              onClick={() => handleOpenChange(false)}
            >
              {t('actions.done')}
            </Button>
          </div>
        </PopoverContent>
      </Popover>
      {useAllTime || !isDefaultRange ? (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onResetDateRange();
          }}
          className="ml-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded p-0.5 hover:bg-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label={t('actions.resetDefaultRange')}
        >
          <XIcon className="size-4 text-muted-foreground" />
        </button>
      ) : null}
    </div>
  );
}

function CallsFilterControls({
  layout,
  statusFilter,
  onStatusFilterChange,
  directionFilter,
  onDirectionFilterChange,
  selectedBranchId,
  onBranchIdChange,
  branches,
  startDate,
  endDate,
  useAllTime,
  onRangeChange,
  onUseAllTimeChange,
  onResetDateRange,
}: Omit<CallsFiltersBarProps, 'searchInput' | 'onSearchInputChange'> & {
  layout: 'row' | 'stack';
}) {
  const { t } = useTranslation('screens');
  const row = layout === 'row';
  const pickerTriggerClass = row
    ? 'h-9 min-w-[140px] shrink-0 sm:w-[200px]'
    : 'h-9 w-full min-w-0';
  const wrapClass = row
    ? 'flex flex-nowrap items-center gap-2'
    : 'flex w-full flex-col gap-4';

  const statusOptions = useMemo<SearchableOptionRow[]>(
    () =>
      TRANSCRIPT_STATUS_FILTER_OPTIONS.map((option) => {
        const Icon = transcriptStatusIcon(option.value);
        return {
          ...option,
          label: t(`chrome.calls.status.${option.value}`),
          icon: (
            <Icon className={cn('size-4 shrink-0', statusFilterIconClass(option.value))} />
          ),
        };
      }),
    [t],
  );

  const directionOptions = useMemo<SearchableOptionRow[]>(
    () => [
      {
        value: 'inbound',
        label: t('chrome.calls.inbound'),
        icon: filterGlyphNode('inbound', 'call-direction'),
      },
      {
        value: 'outbound',
        label: t('chrome.calls.outbound'),
        icon: filterGlyphNode('outbound', 'call-direction'),
      },
    ],
    [t],
  );

  return (
    <div className={wrapClass}>
      <CallsDateRangePicker
        layout={layout}
        startDate={startDate}
        endDate={endDate}
        useAllTime={useAllTime}
        onRangeChange={onRangeChange}
        onUseAllTimeChange={onUseAllTimeChange}
        onResetDateRange={onResetDateRange}
      />
      <SearchableOptionListPicker
        selectedValue={directionFilter}
        onValueChange={(value) => {
          if (value === 'inbound' || value === 'outbound') {
            onDirectionFilterChange(value);
            return;
          }
          onDirectionFilterChange('all');
        }}
        options={directionOptions}
        placeholderLabelWhenAll={t('chrome.calls.allDirections')}
        searchPlaceholder={t('chrome.calls.searchDirections')}
        emptyMessage={t('chrome.calls.noDirectionFound')}
        triggerIcon={filterGlyphNode('inbound', 'call-direction')}
        triggerClassName={pickerTriggerClass}
      />
      <SearchableBranchPicker
        branches={branches}
        selectedBranchId={selectedBranchId}
        onBranchChange={onBranchIdChange}
        triggerClassName={pickerTriggerClass}
      />
      <SearchableOptionListPicker
        selectedValue={statusFilter}
        onValueChange={(value) => {
          const nextStatus: CallsStatusFilter =
            value === 'pending' ||
            value === 'processing' ||
            value === 'ready' ||
            value === 'failed' ||
            value === 'skipped'
              ? value
              : 'all';
          onStatusFilterChange(nextStatus);
        }}
        options={statusOptions}
        placeholderLabelWhenAll={t('actions.allStatuses')}
        searchPlaceholder={t('chrome.planning.searchStatuses')}
        emptyMessage={t('actions.noStatusFound')}
        triggerIcon={<LayoutGrid className="size-4 shrink-0" />}
        triggerClassName={pickerTriggerClass}
      />
    </div>
  );
}

/**
 * Visits/Leads-style toolbar: date, direction, branch, and status on the left; search on the right.
 */
export function CallsFiltersBar({
  searchInput,
  onSearchInputChange,
  statusFilter,
  onStatusFilterChange,
  directionFilter,
  onDirectionFilterChange,
  selectedBranchId,
  onBranchIdChange,
  branches,
  startDate,
  endDate,
  useAllTime,
  onRangeChange,
  onUseAllTimeChange,
  onResetDateRange,
  actions,
}: CallsFiltersBarProps) {
  const { t } = useTranslation('screens');
  const [filtersDialogOpen, setFiltersDialogOpen] = useState(false);

  useEffect(() => {
    function onResize() {
      if (typeof window !== 'undefined' && window.innerWidth >= 768) {
        setFiltersDialogOpen(false);
      }
    }
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  function resetAll() {
    onResetDateRange();
    onDirectionFilterChange('all');
    onBranchIdChange('all');
    onStatusFilterChange('all');
    onSearchInputChange('');
  }

  function renderSearchField(className?: string) {
    return (
      <div className={cn('relative w-full min-w-0 shrink-0 md:w-56 md:max-w-[16rem]', className)}>
        <Input
          value={searchInput}
          onChange={(event) => onSearchInputChange(event.target.value)}
          placeholder={t('chrome.calls.searchPlaceholder')}
          className={cn(filterToolbarSearchInputClassName, searchInput && 'pr-8')}
          aria-label={t('chrome.calls.searchAria')}
        />
        {searchInput ? (
          <button
            type="button"
            onClick={() => onSearchInputChange('')}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:bg-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label={t('actions.clearSearch')}
          >
            <XIcon className="size-4" />
          </button>
        ) : null}
      </div>
    );
  }

  const filterProps = {
    statusFilter,
    onStatusFilterChange,
    directionFilter,
    onDirectionFilterChange,
    selectedBranchId,
    onBranchIdChange,
    branches,
    startDate,
    endDate,
    useAllTime,
    onRangeChange,
    onUseAllTimeChange,
    onResetDateRange,
  };

  return (
    <div className="mb-4 flex shrink-0 flex-col gap-3" data-tour="calls-toolbar">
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
              {t('chrome.calls.filtersDescription')}
            </DialogDescription>
          </DialogHeader>
          <CallsFilterControls {...filterProps} layout="stack" />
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

      <div className="hidden w-full min-w-0 items-center justify-between gap-3 md:flex">
        <div className="min-w-0 flex-1 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
          <div className="flex w-max max-w-full flex-nowrap items-center gap-2">
            <CallsFilterControls {...filterProps} layout="row" />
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
