'use client';

import * as React from 'react';
import type { DateRange } from 'react-day-picker';
import { CalendarIcon, CircleDot, Eye, Filter, LayoutGrid, Send } from 'lucide-react';
import {
  SearchableOptionListPicker,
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
import { Calendar } from '@/components/ui/calendar';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { XIcon } from '@/lib/icons';
import { PAYSLIP_STATUS_FILTER_OPTIONS } from '@/lib/payslips-scope';
import {
  COMPACT_MOBILE_ICON_CLASS,
  COMPACT_MOBILE_LABEL_CLASS,
} from '@/lib/compact-mobile-action';
import { cn } from '@/lib/utils';
import { statusFilterIconClass } from '@/lib/status-filter-icon';
import { useTranslation } from 'react-i18next';

const selectTriggerClass =
  'h-9 border-border bg-background text-foreground sm:w-auto';

export function resetPayslipsDateRangeToDefault(
  onStartDateChange: (v: string) => void,
  onEndDateChange: (v: string) => void,
  onSetUseAllTime: (v: boolean) => void
) {
  const { start, end } = utcMonthStartThroughToday();
  onStartDateChange(formatUtcYmd(start));
  onEndDateChange(formatUtcYmd(end));
  onSetUseAllTime(true);
}

function statusIconFor(value: string): React.ReactNode {
  const tone = statusFilterIconClass(value);
  const v = value.toLowerCase();
  if (v === 'generated') return <CircleDot className={cn('size-4 shrink-0', tone)} />;
  if (v === 'sent') return <Send className={cn('size-4 shrink-0', tone)} />;
  if (v === 'viewed') return <Eye className={cn('size-4 shrink-0', tone)} />;
  return <LayoutGrid className={cn('size-4 shrink-0', tone)} />;
}

export interface PayslipsFiltersBarProps {
  startDate: Date;
  endDate: Date;
  useAllTime: boolean;
  selectedStatus: string;
  onRangeChange: (range: { start: Date; end: Date }) => void;
  onSetUseAllTime: (v: boolean) => void;
  onResetDateRange: () => void;
  onSelectedStatusChange: (v: string) => void;
}

function PayslipsFilterControls({
  layout,
  startDate,
  endDate,
  useAllTime,
  selectedStatus,
  onRangeChange,
  onSetUseAllTime,
  onResetDateRange,
  onSelectedStatusChange,
}: PayslipsFiltersBarProps & { layout: 'row' | 'stack' }) {
  const { t } = useTranslation('screens');
  const row = layout === 'row';
  const rangeBtnWidth = row
    ? 'h-9 min-w-[220px] shrink-0 justify-start text-left font-normal sm:min-w-[260px]'
    : 'h-9 w-full shrink-0 justify-start text-left font-normal';

  const wrapClass = row
    ? 'flex flex-nowrap items-center gap-2'
    : 'flex w-full flex-col gap-4';

  const [dateRangePopoverOpen, setDateRangePopoverOpen] = React.useState(false);
  const [draft, setDraft] = React.useState<DateRange | undefined>({
    from: startDate,
    to: endDate,
  });
  const skipApplyOnCloseRef = React.useRef(false);

  const statusOptions: SearchableOptionRow[] = PAYSLIP_STATUS_FILTER_OPTIONS.map((o) => ({
    value: o.value,
    label: o.value === 'all' ? t('actions.allStatuses') : t(`chrome.payslips.status.${o.value}`),
    icon: statusIconFor(o.value),
  }));

  const statusVal = selectedStatus || 'all';

  const rangeLabel = useAllTime
    ? t('actions.allTime')
    : formatUtcYmd(startDate) === formatUtcYmd(endDate)
      ? formatUtcCalendarLabel(startDate)
      : `${formatUtcCalendarLabel(startDate)} – ${formatUtcCalendarLabel(endDate)}`;

  function handleDatePopoverOpenChange(open: boolean) {
    if (open) {
      skipApplyOnCloseRef.current = false;
      setDraft({ from: startDate, to: endDate });
      setDateRangePopoverOpen(true);
      return;
    }
    if (!skipApplyOnCloseRef.current && !useAllTime) {
      const from = draft?.from ?? startDate;
      const to = draft?.to ?? draft?.from ?? endDate;
      const ordered = orderUtcCalendarRange(from, to);
      onRangeChange({ start: ordered.start, end: ordered.end });
    }
    skipApplyOnCloseRef.current = false;
    setDateRangePopoverOpen(false);
  }

  const handleShortcutToday = React.useCallback(() => {
    skipApplyOnCloseRef.current = true;
    const t = utcToday();
    onSetUseAllTime(false);
    onRangeChange({ start: t, end: t });
    setDateRangePopoverOpen(false);
  }, [onRangeChange, onSetUseAllTime]);

  const handleShortcutThisMonth = React.useCallback(() => {
    skipApplyOnCloseRef.current = true;
    const { start, end } = utcMonthStartThroughToday();
    onSetUseAllTime(false);
    onRangeChange({ start, end });
    setDateRangePopoverOpen(false);
  }, [onRangeChange, onSetUseAllTime]);

  const handleShortcutWholeMonth = React.useCallback(() => {
    skipApplyOnCloseRef.current = true;
    const { from, to } = getUtcMonthRange(utcToday());
    onSetUseAllTime(false);
    onRangeChange({
      start: utcDateFromYmd(from),
      end: utcDateFromYmd(to),
    });
    setDateRangePopoverOpen(false);
  }, [onRangeChange, onSetUseAllTime]);

  return (
    <div className={wrapClass}>
      <div className={cn('flex items-center gap-0', !row && 'w-full min-w-0')}>
        <Popover open={dateRangePopoverOpen} onOpenChange={handleDatePopoverOpenChange}>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="outline"
              className={cn(rangeBtnWidth, reportsFilterSelectTriggerClass)}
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
                <span className="text-xs text-muted-foreground">
                  or pick a UTC range below
                </span>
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
                onSetUseAllTime(false);
                setDraft({
                  from: range.from
                    ? utcCalendarDateFromLocalPickerDate(range.from)
                    : undefined,
                  to: range.to
                    ? utcCalendarDateFromLocalPickerDate(range.to)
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
        {!useAllTime ? (
          <button
            type="button"
            onClick={onResetDateRange}
            className="ml-0.5 shrink-0 rounded p-0.5 text-red-600 hover:bg-red-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label={t('chrome.payslips.resetToAllTime')}
          >
            <XIcon className="size-4 text-red-600" />
          </button>
        ) : null}
      </div>

      <SearchableOptionListPicker
        selectedValue={statusVal}
        onValueChange={onSelectedStatusChange}
        options={statusOptions}
        placeholderLabelWhenAll={t('actions.allStatuses')}
        searchPlaceholder={t('chrome.planning.searchStatuses')}
        emptyMessage={t('actions.noStatusFound')}
        triggerIcon={<LayoutGrid className="size-4 shrink-0" />}
        triggerClassName={cn(reportsFilterSelectTriggerClass, row ? 'w-auto' : 'w-full')}
      />
    </div>
  );
}

export function PayslipsFiltersBar(props: PayslipsFiltersBarProps) {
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

  return (
    <div className="mb-4 flex shrink-0 flex-col gap-3">
      <div className="flex w-full min-w-0 items-center justify-end gap-2 md:hidden">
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
      </div>

      <Dialog open={filtersDialogOpen} onOpenChange={setFiltersDialogOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto md:max-w-md">
          <DialogHeader>
            <DialogTitle>{t('actions.filters')}</DialogTitle>
            <DialogDescription>
              {t('chrome.payslips.filtersDescription')}
            </DialogDescription>
          </DialogHeader>
          <PayslipsFilterControls layout="stack" {...props} />
        </DialogContent>
      </Dialog>

      <div className="hidden w-full min-w-0 items-center justify-between gap-3 md:flex">
        <div className="min-w-0 flex-1 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
          <div className="flex w-max max-w-full flex-nowrap items-center gap-2">
            <PayslipsFilterControls layout="row" {...props} />
          </div>
        </div>
      </div>
    </div>
  );
}

export function payslipsFilterDatesFromState(
  useAllTime: boolean,
  startDate: Date,
  endDate: Date
): { startDate?: string; endDate?: string } {
  if (useAllTime) return {};
  return {
    startDate: formatUtcYmd(startDate),
    endDate: formatUtcYmd(endDate),
  };
}

export function payslipsDateStateFromYmd(from: string, to: string): { start: Date; end: Date } {
  return {
    start: utcDateFromYmd(from),
    end: utcDateFromYmd(to),
  };
}
