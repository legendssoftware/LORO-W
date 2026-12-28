'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { DateRange } from 'react-day-picker';
import { CalendarIcon, Download, Filter, Loader2 } from 'lucide-react';
import type { BranchListItem } from '@/api/types/branch';
import {
  reportsFilterPortalHighZ,
  reportsFilterSelectTriggerClass,
  SearchableBranchPicker,
  SearchableOptionListPicker,
  SearchableUserPicker,
  type ReportsFilterUserPickable,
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
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  formatUtcCalendarLabel,
  formatUtcYmd,
  localPickerDateFromUtcCalendarDate,
  orderUtcCalendarRange,
  previousMondayToSaturdayUtcRange,
  utcCalendarDateFromLocalPickerDate,
  utcToday,
} from '@/lib/utils/overview-daily-summary';
import { resolveUserBranchUid } from '@/app/reports/lib/reports-user-branch';
import { allCountriesFlagNode, countryOrPlaceNode, knownCountryFlag } from '@/lib/filter-glyphs';
import { getCountryFlag } from '@/lib/utils/country-flags';
import {
  CompactMobileLabel,
  COMPACT_MOBILE_ICON_CLASS,
  COMPACT_MOBILE_LABEL_CLASS,
} from '@/lib/compact-mobile-action';
import { cn } from '@/lib/utils';
import { useTranslation } from 'react-i18next';
import { ReportsActiveFilters } from './reports-active-filters';

/** ERP country codes used by stores/products sales (ALL expands server-side). */
export const REPORTS_OVERVIEW_ERP_COUNTRIES = [
  'SA',
  'BOT',
  'ZAM',
  'MOZ',
  'ZW',
  'ZWI',
  'MAL',
  'CON',
  'TAN',
] as const;

export type ReportsOverviewErpCountry =
  (typeof REPORTS_OVERVIEW_ERP_COUNTRIES)[number];

export interface ReportsDashboardToolbarProps {
  startDate: Date;
  endDate: Date;
  onRangeChange: (range: { start: Date; end: Date }) => void;
  /** When true, show branch / user / country pickers. */
  showDimensionFilters?: boolean;
  branches?: BranchListItem[];
  users?: ReportsFilterUserPickable[];
  selectedBranchId?: string;
  onBranchChange?: (branchId: string) => void;
  selectedUserId?: string;
  onUserChange?: (uid: string) => void;
  selectedCountry?: string;
  onCountryChange?: (country: string) => void;
  onExportTravel?: () => void;
  travelExportLoading?: boolean;
  /** driver.js anchor on the desktop travel export button. */
  exportDataTour?: string;
}

interface ReportsDashboardFilterControlsProps
  extends ReportsDashboardToolbarProps {
  layout: 'row' | 'stack';
}

function ReportsDashboardFilterControls({
  layout,
  startDate,
  endDate,
  onRangeChange,
  showDimensionFilters = false,
  branches = [],
  users = [],
  selectedBranchId = 'all',
  onBranchChange,
  selectedUserId = 'all',
  onUserChange,
  selectedCountry = 'all',
  onCountryChange,
  onExportTravel,
  travelExportLoading = false,
  exportDataTour,
}: ReportsDashboardFilterControlsProps) {
  const { t } = useTranslation('screens');
  const [dateRangePopoverOpen, setDateRangePopoverOpen] = useState(false);
  // Draft is kept in local-picker form (what react-day-picker emits/expects) and
  // converted to UTC calendar dates only when committed.
  const [draft, setDraft] = useState<DateRange | undefined>(() => ({
    from: localPickerDateFromUtcCalendarDate(startDate),
    to: localPickerDateFromUtcCalendarDate(endDate),
  }));
  const skipApplyOnCloseRef = useRef(false);

  const commitDraft = useCallback(
    (range: DateRange | undefined) => {
      if (!range?.from) return;
      onRangeChange(
        orderUtcCalendarRange(
          utcCalendarDateFromLocalPickerDate(range.from),
          utcCalendarDateFromLocalPickerDate(range.to ?? range.from)
        )
      );
    },
    [onRangeChange]
  );

  const today = utcToday();
  const isToday =
    formatUtcYmd(startDate) === formatUtcYmd(today) &&
    formatUtcYmd(endDate) === formatUtcYmd(today);

  const rangeLabel =
    formatUtcYmd(startDate) === formatUtcYmd(endDate)
      ? formatUtcCalendarLabel(startDate)
      : `${formatUtcCalendarLabel(startDate)} – ${formatUtcCalendarLabel(endDate)}`;

  const countryOptions: SearchableOptionRow[] = useMemo(
    () =>
      REPORTS_OVERVIEW_ERP_COUNTRIES.map((code) => {
        const info = getCountryFlag(code);
        const flag = knownCountryFlag(code);
        return {
          value: code,
          label: flag ? info.name : code,
          icon: countryOrPlaceNode(code),
          searchExtra: `${code} ${info.name}`,
        };
      }),
    []
  );

  const usersForPicker = useMemo(() => {
    if (selectedBranchId === 'all') return users;
    const branchUid = Number(selectedBranchId);
    if (!Number.isFinite(branchUid)) return users;
    return users.filter((u) => resolveUserBranchUid(u) === branchUid);
  }, [users, selectedBranchId]);

  const handleDatePopoverOpenChange = useCallback(
    (open: boolean) => {
      if (open) {
        skipApplyOnCloseRef.current = false;
        setDraft({
          from: localPickerDateFromUtcCalendarDate(startDate),
          to: localPickerDateFromUtcCalendarDate(endDate),
        });
        setDateRangePopoverOpen(true);
        return;
      }
      if (!skipApplyOnCloseRef.current) commitDraft(draft);
      skipApplyOnCloseRef.current = false;
      setDateRangePopoverOpen(false);
    },
    [draft, commitDraft, startDate, endDate]
  );

  const isStack = layout === 'stack';
  const pickerTriggerClass = isStack
    ? cn(reportsFilterSelectTriggerClass, 'w-full')
    : 'min-w-[10rem] sm:min-w-[12rem]';

  return (
    <div
      className={cn(
        isStack
          ? 'flex flex-col gap-3'
          : 'flex flex-wrap items-center gap-2'
      )}
    >
      <Popover
        open={dateRangePopoverOpen}
        onOpenChange={handleDatePopoverOpenChange}
      >
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className={cn(
              'h-9 gap-2 font-normal',
              isStack && 'w-full justify-start',
              !isToday && 'border-violet-300'
            )}
          >
            <CalendarIcon className="size-4 shrink-0 opacity-70" aria-hidden />
            <span className="truncate">{rangeLabel}</span>
          </Button>
        </PopoverTrigger>
        <PopoverContent
          className={cn(
            'w-auto max-w-[calc(100vw-2rem)] p-0',
            isStack && 'w-[min(100%,20rem)]',
            reportsFilterPortalHighZ
          )}
          align="start"
        >
          <Calendar
            mode="range"
            selected={draft}
            onSelect={setDraft}
            numberOfMonths={isStack ? 1 : 2}
            defaultMonth={localPickerDateFromUtcCalendarDate(startDate)}
            className={isStack ? 'w-full [--cell-size:2.25rem]' : undefined}
            classNames={
              isStack
                ? {
                    root: 'w-full',
                    months: 'relative flex w-full flex-col',
                    month: 'flex w-full flex-col gap-3',
                  }
                : undefined
            }
          />
          <div className="flex flex-wrap items-center justify-end gap-2 border-t px-3 py-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                skipApplyOnCloseRef.current = true;
                const today = utcToday();
                onRangeChange({ start: today, end: today });
                setDateRangePopoverOpen(false);
              }}
            >
              {t('chrome.reports.today')}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                skipApplyOnCloseRef.current = true;
                const range = previousMondayToSaturdayUtcRange();
                onRangeChange({ start: range.start, end: range.end });
                setDateRangePopoverOpen(false);
              }}
            >
              {t('chrome.reports.lastWeekMonSat')}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                skipApplyOnCloseRef.current = true;
                setDateRangePopoverOpen(false);
              }}
            >
              {t('actions.cancel')}
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => {
                if (!draft?.from) return;
                commitDraft(draft);
                skipApplyOnCloseRef.current = true;
                setDateRangePopoverOpen(false);
              }}
            >
              {t('actions.apply')}
            </Button>
          </div>
        </PopoverContent>
      </Popover>

      {showDimensionFilters ? (
        <>
          <SearchableBranchPicker
            branches={branches}
            selectedBranchId={selectedBranchId}
            onBranchChange={(id) => onBranchChange?.(id)}
            triggerClassName={pickerTriggerClass}
          />
          <SearchableUserPicker
            users={usersForPicker}
            branches={branches}
            selectedUid={selectedUserId}
            onUidChange={(uid) => onUserChange?.(uid)}
            triggerClassName={pickerTriggerClass}
          />
          <SearchableOptionListPicker
            options={countryOptions}
            selectedValue={selectedCountry}
            onValueChange={(v) => onCountryChange?.(v)}
            placeholderLabelWhenAll={t('chrome.reports.allCountries')}
            searchPlaceholder={t('chrome.reports.searchCountries')}
            triggerIcon={allCountriesFlagNode()}
            triggerClassName={pickerTriggerClass}
          />
        </>
      ) : null}

      {onExportTravel && !isStack ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="ml-auto h-9 shrink-0 gap-1.5"
          disabled={travelExportLoading}
          onClick={() => onExportTravel()}
          data-tour={!isStack ? exportDataTour : undefined}
        >
          {travelExportLoading ? (
            <Loader2 className="size-4 animate-spin" aria-hidden />
          ) : (
            <Download className="size-4" aria-hidden />
          )}
          {t('chrome.reports.travelReport')}
        </Button>
      ) : null}
    </div>
  );
}

export function ReportsDashboardToolbar(props: ReportsDashboardToolbarProps) {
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

  return (
    <div data-slot="reports-dashboard-toolbar">
      <ReportsActiveFilters
        className="mb-2"
        startDate={props.startDate}
        endDate={props.endDate}
        branches={props.branches}
        selectedBranchId={props.selectedBranchId}
        users={props.users}
        selectedUserId={props.selectedUserId}
        selectedCountry={props.selectedCountry}
      />
      <div className="mb-2 flex w-full min-w-0 items-center justify-end gap-2 overflow-x-auto md:hidden [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
        <Button
          type="button"
          variant="outline"
          compactMobile
          onClick={() => setFiltersDialogOpen(true)}
          aria-label={t('actions.filter')}
        >
          <Filter className={COMPACT_MOBILE_ICON_CLASS} aria-hidden />
          <span className={COMPACT_MOBILE_LABEL_CLASS}>{t('actions.filter')}</span>
        </Button>
        {props.onExportTravel ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            compactMobile
            disabled={props.travelExportLoading}
            onClick={() => props.onExportTravel?.()}
            aria-label={t('chrome.reports.travelReport')}
            data-tour={props.exportDataTour}
          >
            {props.travelExportLoading ? (
              <Loader2 className={cn(COMPACT_MOBILE_ICON_CLASS, 'animate-spin')} aria-hidden />
            ) : (
              <Download className={COMPACT_MOBILE_ICON_CLASS} aria-hidden />
            )}
            <CompactMobileLabel>{t('chrome.reports.travelReport')}</CompactMobileLabel>
          </Button>
        ) : null}
      </div>

      <Dialog open={filtersDialogOpen} onOpenChange={setFiltersDialogOpen}>
        <DialogContent className="max-h-[85vh] overflow-x-hidden overflow-y-auto p-4 md:max-w-md md:p-6">
          <DialogHeader>
            <DialogTitle>{t('actions.filters')}</DialogTitle>
            <DialogDescription>
              {t('chrome.reports.filtersDescription')}
            </DialogDescription>
          </DialogHeader>
          <ReportsDashboardFilterControls layout="stack" {...props} />
        </DialogContent>
      </Dialog>

      <div className="hidden md:flex flex-wrap items-center gap-2">
        <ReportsDashboardFilterControls layout="row" {...props} />
      </div>
    </div>
  );
}
