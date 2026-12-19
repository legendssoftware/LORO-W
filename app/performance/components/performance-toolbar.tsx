'use client';

import { Filter, Layers, RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { DateRange } from 'react-day-picker';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  CompactMobileLabel,
  COMPACT_MOBILE_ACTION_CLASS,
  COMPACT_MOBILE_ICON_CLASS,
  COMPACT_MOBILE_LABEL_CLASS,
} from '@/lib/compact-mobile-action';
import { cn } from '@/lib/utils';
import type { PerformanceFilters } from '@/api/types/reports-performance';
import { getCountriesDisplayLabel } from '../lib/performance-countries';
import {
  formatDateRangeLabel,
  formatLocalYmd,
  getLocalTodayIsoDate,
  parseLocalYmd,
} from '../lib/dates';
import { useIsMdUp } from '../lib/use-media-md';

interface PerformanceToolbarProps {
  filters: PerformanceFilters;
  hasActiveFilters: boolean;
  showConsolidatedView: boolean;
  /** Green refresh is for a later visit, when the page is showing cached data. */
  emphasizeRefresh?: boolean;
  isRefetching: boolean;
  onToggleFilters: () => void;
  onToggleConsolidatedView: () => void;
  onRefresh: () => void;
  onClearFilters: () => void;
  onDateRangeChange: (startDate: string, endDate: string) => void;
}

export function PerformanceToolbar({
  filters,
  hasActiveFilters,
  showConsolidatedView,
  emphasizeRefresh = false,
  isRefetching,
  onToggleFilters,
  onToggleConsolidatedView,
  onRefresh,
  onClearFilters,
  onDateRangeChange,
}: PerformanceToolbarProps) {
  const { t } = useTranslation('screens');
  const start = parseLocalYmd(filters.dateRange?.startDate ?? getLocalTodayIsoDate());
  const end = parseLocalYmd(filters.dateRange?.endDate ?? getLocalTodayIsoDate());
  const range: DateRange = { from: start, to: end };
  const dateLabel = filters.dateRange
    ? formatDateRangeLabel(filters.dateRange.startDate, filters.dateRange.endDate)
    : t('actions.selectDates');
  const isMdUp = useIsMdUp();

  return (
    <div
      className="mb-4 space-y-3 rounded-xl border bg-card p-3 shadow-sm sm:p-4"
      data-tour="performance-toolbar"
    >
      <p className="truncate text-xs text-muted-foreground sm:text-sm">
        {getCountriesDisplayLabel(filters.countries, t('chrome.performance.toolbar.allCountries'))}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <Popover>
          <PopoverTrigger asChild>
            <Button type="button" variant="outline" className="h-9 max-w-full truncate">
              {dateLabel}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="range"
              selected={range}
              numberOfMonths={isMdUp ? 2 : 1}
              onSelect={(next) => {
                if (!next?.from) return;
                onDateRangeChange(
                  formatLocalYmd(next.from),
                  formatLocalYmd(next.to ?? next.from)
                );
              }}
            />
          </PopoverContent>
        </Popover>
        <Button
          type="button"
          variant="outline"
          className={COMPACT_MOBILE_ACTION_CLASS}
          onClick={onToggleFilters}
          aria-label={t('actions.filter')}
        >
          <Filter className={COMPACT_MOBILE_ICON_CLASS} aria-hidden />
          <span className={COMPACT_MOBILE_LABEL_CLASS}>{t('actions.filter')}</span>
        </Button>
        <Button
          type="button"
          variant={showConsolidatedView ? 'default' : 'outline'}
          compactMobile
          onClick={onToggleConsolidatedView}
          data-tour="performance-consolidated-toggle"
          aria-label={
            showConsolidatedView
              ? t('chrome.performance.toolbar.performanceReport')
              : t('chrome.performance.toolbar.consolidatedReport')
          }
        >
          <Layers className={COMPACT_MOBILE_ICON_CLASS} aria-hidden />
          <CompactMobileLabel>
            {showConsolidatedView
              ? t('chrome.performance.toolbar.performanceReport')
              : t('chrome.performance.toolbar.consolidatedReport')}
          </CompactMobileLabel>
        </Button>
        <Button
          type="button"
          variant={emphasizeRefresh ? 'success' : 'outline'}
          compactMobile
          onClick={onRefresh}
          disabled={isRefetching}
          aria-label={isRefetching ? t('actions.refreshing') : t('actions.refresh')}
        >
          <RefreshCw
            className={cn(COMPACT_MOBILE_ICON_CLASS, isRefetching && 'animate-spin')}
            aria-hidden
          />
          <CompactMobileLabel>
            {isRefetching ? t('actions.refreshing') : t('actions.refresh')}
          </CompactMobileLabel>
        </Button>
        {hasActiveFilters ? (
          <Button type="button" variant="ghost" className="h-9" onClick={onClearFilters}>
            {t('actions.clearFilters')}
          </Button>
        ) : null}
      </div>
    </div>
  );
}
