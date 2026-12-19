'use client';

import { Fragment, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { format } from 'date-fns';
import {
  AlertTriangle,
  Boxes,
  CalendarIcon,
  Camera,
  ChevronRight,
  ChevronsUpDown,
  Clock3,
  Filter,
  Info,
  LayoutDashboard,
  List,
  MapPinned,
  Search,
} from 'lucide-react';
import { useSessionSync, useStoreOperationsDashboard, useStoreViewDayDetail, useTokenReady } from '@/api/hooks';
import { useCreateBaselineFromEventMutation } from '@/api/hooks/use-view-cameras';
import { getBranchDisplayLabel } from '@/api/types/branch';
import type { StoreOperationsStore, StoreViewDayDetail, ViewDayEvent } from '@/api/types/store-operations';
import {
  SearchableOptionListPicker,
  reportsFilterPortalHighZ,
  reportsFilterSelectTriggerClass,
  type SearchableOptionRow,
} from '@/components/filters/searchable-filter-comboboxes';
import { LoadingSpinner } from '@/components/loading-spinner';
import { QueryErrorBanner } from '@/components/query-error-banner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from '@/components/ui/carousel';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Progress } from '@/components/ui/progress';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  LeadsListPagination,
  type LeadsPageSize,
} from '@/app/leads/components/leads-list-pagination';
import { StockTakeTab } from '@/app/store-operations/stock-take-tab';
import { canAccessStoreOperations } from '@/lib/access';
import { getQueryErrorMessage } from '@/lib/api/query-error';
import { XIcon } from '@/lib/icons';
import {
  defaultDateRange,
  formatIsoToDisplay,
  parseFlexibleDate,
  toIsoDateString,
} from '@/lib/user-form/date-input';
import {
  allCountriesFlagNode,
  countryOrPlaceNode,
  knownCountryFlag,
  labelWithoutLeadingFlag,
} from '@/lib/filter-glyphs';
import { getCountryFlag, normalizeBranchCountryCodeForGrouping } from '@/lib/utils/country-flags';
import { appPageMainClass } from '@/lib/page-shell';
import {
  COMPACT_MOBILE_ACTION_CLASS,
  COMPACT_MOBILE_ICON_CLASS,
  COMPACT_MOBILE_LABEL_CLASS,
} from '@/lib/compact-mobile-action';
import { cn } from '@/lib/utils';
import { useTranslation } from 'react-i18next';

const FEATURES = [
  { titleKey: 'chrome.storeOps.features.gps.title', bodyKey: 'chrome.storeOps.features.gps.body' },
  { titleKey: 'chrome.storeOps.features.alerts.title', bodyKey: 'chrome.storeOps.features.alerts.body' },
  { titleKey: 'chrome.storeOps.features.checklists.title', bodyKey: 'chrome.storeOps.features.checklists.body' },
  { titleKey: 'chrome.storeOps.features.stockTake.title', bodyKey: 'chrome.storeOps.features.stockTake.body' },
  { titleKey: 'chrome.storeOps.features.kpis.title', bodyKey: 'chrome.storeOps.features.kpis.body' },
  { titleKey: 'chrome.storeOps.features.roles.title', bodyKey: 'chrome.storeOps.features.roles.body' },
  { titleKey: 'chrome.storeOps.features.erp.title', bodyKey: 'chrome.storeOps.features.erp.body' },
] as const;

const STATUS_LABEL: Record<string, string> = {
  open: 'Open',
  closed: 'Closed',
  missed: 'Missed',
  not_open: 'Not open',
  not_scheduled: 'Not scheduled',
};

const ALL_FILTER = 'all';
const STORE_COUNTRY_ORDER = ['SA', 'BOT', 'ZAM', 'MOZ', 'ZW', 'ZWI', 'MAL', 'CON', 'TAN', 'NAM', 'LS', 'SZ'] as const;

export interface StoreCountryGroup {
  countryCode: string;
  stores: StoreOperationsStore[];
}

export function storeCountryCode(store: StoreOperationsStore): string {
  return normalizeBranchCountryCodeForGrouping({
    uid: store.branchUid,
    name: store.name,
    alias: store.alias,
    country: store.country,
  });
}

/** Group branches under a country, in a stable country order, then by branch name. */
export function groupStoresByCountry(stores: StoreOperationsStore[]): StoreCountryGroup[] {
  const byCountry = new Map<string, StoreOperationsStore[]>();
  for (const store of stores) {
    const countryCode = storeCountryCode(store);
    const list = byCountry.get(countryCode) ?? [];
    list.push(store);
    byCountry.set(countryCode, list);
  }

  for (const list of byCountry.values()) {
    list.sort((a, b) => {
      const aLabel = getBranchDisplayLabel({ name: a.name, alias: a.alias }) || a.name;
      const bLabel = getBranchDisplayLabel({ name: b.name, alias: b.alias }) || b.name;
      return aLabel.localeCompare(bLabel);
    });
  }

  const known = STORE_COUNTRY_ORDER.filter((code) => byCountry.has(code));
  const extra = Array.from(byCountry.keys())
    .filter((code) => !STORE_COUNTRY_ORDER.includes(code as (typeof STORE_COUNTRY_ORDER)[number]))
    .sort((a, b) => getCountryFlag(a).name.localeCompare(getCountryFlag(b).name));

  return [...known, ...extra].map((countryCode) => ({
    countryCode,
    stores: byCountry.get(countryCode) ?? [],
  }));
}

export type StoreCardFilter =
  | 'all'
  | 'opened_on_time'
  | 'late'
  | 'missed'
  | 'closed_on_time'
  | 'checklists';

export type OpeningTone = 'missed' | 'late' | 'early' | 'on_time' | 'neutral';
const FILTER_TRIGGER_CLASS = 'h-9 min-w-0 w-[160px] shrink-0';
const FILTER_TRIGGER_STACK = 'h-9 w-full min-w-0';
const TAB_LIST_CLASS =
  'mb-4 h-auto w-full justify-start gap-0 rounded-none bg-transparent p-0 text-muted-foreground';
const TAB_TRIGGER_CLASS = cn(
  'relative inline-flex h-auto items-center gap-2 rounded-none border-0 border-b-2 border-transparent',
  'bg-transparent px-3 pb-2.5 pt-1.5 text-sm font-medium text-muted-foreground shadow-none',
  'ring-offset-background transition-colors hover:text-foreground',
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
  'data-[state=active]:border-violet-600 data-[state=active]:bg-transparent',
  'data-[state=active]:text-foreground data-[state=active]:shadow-none',
);

export function StoreOperationsContent() {
  const { t } = useTranslation('screens');
  const { isTokenReady } = useTokenReady();
  const { backendUserData, isSyncing } = useSessionSync();
  const accessLevel = typeof backendUserData?.accessLevel === 'string' ? backendUserData.accessLevel : undefined;
  const allowed = canAccessStoreOperations(accessLevel);
  const [date, setDate] = useState(() => format(new Date(), 'yyyy-MM-dd'));
  const [country, setCountry] = useState(ALL_FILTER);
  const [region, setRegion] = useState(ALL_FILTER);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<LeadsPageSize>(25);
  const [filtersDialogOpen, setFiltersDialogOpen] = useState(false);
  const [featuresOpen, setFeaturesOpen] = useState(false);
  const [tab, setTab] = useState('overview');
  const [cardFilter, setCardFilter] = useState<StoreCardFilter>('all');
  const [detailStore, setDetailStore] = useState<StoreOperationsStore | null>(null);
  const [stockTakeSearch, setStockTakeSearch] = useState('');
  const [stockTakeCycle, setStockTakeCycle] = useState<1 | 2 | 3 | undefined>(undefined);
  const [stockTakeActiveCycle, setStockTakeActiveCycle] = useState<1 | 2 | 3>(1);
  const query = useStoreOperationsDashboard(
    {
      date,
      ...(country !== ALL_FILTER ? { country } : {}),
      ...(region !== ALL_FILTER ? { region } : {}),
    },
    isTokenReady && allowed,
  );

  const countries = query.data?.filters.countries ?? [];
  const regions = query.data?.filters.regions ?? [];

  useEffect(() => {
    function onResize() {
      if (typeof window !== 'undefined' && window.innerWidth >= 768) {
        setFiltersDialogOpen(false);
      }
    }
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    setPage(1);
  }, [date, country, region, pageSize]);

  useEffect(() => {
    if (region === ALL_FILTER) return;
    if (!regions.includes(region)) setRegion(ALL_FILTER);
  }, [region, regions]);

  if (!isTokenReady || isSyncing) {
    return <LoadingSpinner wrapperClassName="py-24" />;
  }

  if (!allowed) {
    return (
      <main className={appPageMainClass}>
        <h1 className="text-xl font-semibold text-foreground sm:text-2xl">{t('pages.storeOperations.title')}</h1>
        <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
          {t('pages.storeOperations.denied')}
        </p>
      </main>
    );
  }

  const data = query.data;
  const stores = (data?.stores ?? []).filter((store) => storeMatchesCard(store, cardFilter));
  const groupedStores = groupStoresByCountry(stores);
  const orderedStores = groupedStores.flatMap((group) => group.stores);
  const total = orderedStores.length;
  const totalPages = total > 0 ? Math.ceil(total / pageSize) : 0;
  const safePage = totalPages === 0 ? 1 : Math.min(page, totalPages);
  const pagedStores = orderedStores.slice((safePage - 1) * pageSize, safePage * pageSize);

  function selectCard(next: StoreCardFilter) {
    setCardFilter((current) => nextCardFilter(current, next));
    setPage(1);
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <main className={cn(appPageMainClass, 'flex min-h-0 flex-1 flex-col overflow-y-auto')}>
        <div className="mb-6 flex shrink-0 flex-col gap-4 sm:flex-row sm:items-start sm:justify-between" data-tour="store-operations-page-header">
          <div>
            <h1 className="text-xl font-semibold text-foreground sm:text-2xl">
              {t('pages.storeOperations.title')}
            </h1>
            <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
              {t('pages.storeOperations.description')}
            </p>
          </div>
        </div>

        <Tabs
          value={tab}
          onValueChange={setTab}
          className="flex min-h-0 flex-1 flex-col"
        >
          <TabsList className={TAB_LIST_CLASS} data-tour="store-operations-tabs">
            <TabsTrigger value="overview" className={TAB_TRIGGER_CLASS}>
              <LayoutDashboard className="size-4" aria-hidden />
              {t('chrome.common.overview')}
            </TabsTrigger>
            <TabsTrigger value="details" className={TAB_TRIGGER_CLASS}>
              <List className="size-4" aria-hidden />
              {t('chrome.common.details')}
            </TabsTrigger>
            <TabsTrigger value="stock-take" className={TAB_TRIGGER_CLASS}>
              <Boxes className="size-4" aria-hidden />
              Stock Take
            </TabsTrigger>
          </TabsList>

        <div className="mb-4 flex shrink-0 flex-col gap-3" data-tour="store-operations-filters">
          <div className="flex w-full min-w-0 flex-nowrap items-center gap-2 overflow-x-auto md:hidden [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            <Button
              type="button"
              variant="outline"
              className={cn(
                COMPACT_MOBILE_ACTION_CLASS,
                'shrink-0 border-border bg-background text-foreground'
              )}
              onClick={() => setFiltersDialogOpen(true)}
              aria-label={t('actions.filter')}
            >
              <Filter className={COMPACT_MOBILE_ICON_CLASS} aria-hidden />
              <span className={COMPACT_MOBILE_LABEL_CLASS}>{t('actions.filter')}</span>
            </Button>
            {tab === 'stock-take' ? (
              <StockTakeFilterExtras
                search={stockTakeSearch}
                onSearchChange={setStockTakeSearch}
                activeCycle={stockTakeActiveCycle}
                onCycleChange={setStockTakeCycle}
                compact
              />
            ) : (
              <div className="min-w-0 flex-1" />
            )}
            <FeaturesButton onClick={() => setFeaturesOpen(true)} />
          </div>

          <Dialog open={filtersDialogOpen} onOpenChange={setFiltersDialogOpen}>
            <DialogContent className="max-h-[85vh] overflow-y-auto md:max-w-md">
              <DialogHeader>
                <DialogTitle>{t('actions.filters')}</DialogTitle>
                <DialogDescription>
                  {t('chrome.storeOps.filtersDescription')}
                </DialogDescription>
              </DialogHeader>
              <StoreOperationsFilterControls
                layout="stack"
                date={date}
                onDateChange={setDate}
                country={country}
                onCountryChange={setCountry}
                countries={countries}
                region={region}
                onRegionChange={setRegion}
                regions={regions}
              />
            </DialogContent>
          </Dialog>

          <div className="hidden w-full min-w-0 items-center gap-3 md:flex">
            <div className="min-w-0 shrink-0 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
              <StoreOperationsFilterControls
                layout="row"
                date={date}
                onDateChange={setDate}
                country={country}
                onCountryChange={setCountry}
                countries={countries}
                region={region}
                onRegionChange={setRegion}
                regions={regions}
              />
            </div>
            {tab === 'stock-take' ? (
              <StockTakeFilterExtras
                search={stockTakeSearch}
                onSearchChange={setStockTakeSearch}
                activeCycle={stockTakeActiveCycle}
                onCycleChange={setStockTakeCycle}
                compact
              />
            ) : (
              <div className="min-w-0 flex-1" />
            )}
            <div className="flex shrink-0 items-center gap-2">
              <FeaturesButton onClick={() => setFeaturesOpen(true)} />
            </div>
          </div>
        </div>

        <FeaturesDialog open={featuresOpen} onOpenChange={setFeaturesOpen} />

        {query.isError || data ? <span className="sr-only" data-tour="store-operations-settled" /> : null}

        {tab !== 'stock-take' && query.isError ? (
          <QueryErrorBanner
            className="mb-4 shrink-0"
            message={getQueryErrorMessage(query.error)}
            onRetry={() => query.refetch()}
          />
        ) : null}

        {tab !== 'stock-take' && query.isLoading ? <LoadingSpinner wrapperClassName="py-16" /> : null}

        {data ? (
          <>
            <TabsContent value="overview" className="mt-0 flex min-h-0 flex-1 flex-col outline-none">
              <section className="mb-4 grid shrink-0 gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6" data-tour="store-operations-summary">
                <SummaryCard
                  label={t('chrome.storeOps.totalStores')}
                  value={String(data.summary.totalStores)}
                  active={cardFilter === 'all'}
                  onClick={() => selectCard('all')}
                />
                <SummaryCard
                  label={t('chrome.storeOps.openedOnTime')}
                  value={String(data.summary.openedOnTime)}
                  hint={formatPercent(data.summary.openedOnTimePercent)}
                  active={cardFilter === 'opened_on_time'}
                  onClick={() => selectCard('opened_on_time')}
                />
                <SummaryCard
                  label={t('chrome.storeOps.lateOpening')}
                  value={String(data.summary.lateOpenings)}
                  hint={formatPercent(data.summary.latePercent)}
                  active={cardFilter === 'late'}
                  onClick={() => selectCard('late')}
                />
                <SummaryCard
                  label={t('chrome.storeOps.missedOpenings')}
                  value={String(data.summary.missedOpenings)}
                  active={cardFilter === 'missed'}
                  onClick={() => selectCard('missed')}
                />
                <SummaryCard
                  label={t('chrome.storeOps.closedOnTime')}
                  value={String(data.summary.closedOnTime)}
                  hint={formatPercent(data.summary.closedOnTimePercent)}
                  active={cardFilter === 'closed_on_time'}
                  onClick={() => selectCard('closed_on_time')}
                />
                <SummaryCard
                  label={t('chrome.storeOps.checklistsCompleted')}
                  value={String(data.summary.checklistsCompleted)}
                  hint={formatPercent(data.summary.checklistsPercent)}
                  active={cardFilter === 'checklists'}
                  onClick={() => selectCard('checklists')}
                />
              </section>

              <div className="flex min-h-[28rem] flex-1 flex-col overflow-hidden rounded-xl border border-border bg-card" data-tour="store-operations-stores">
                <h2 className="shrink-0 border-b border-border px-4 py-3 text-sm font-semibold">
                  {t('chrome.storeOps.storeStatus')}
                </h2>
                <div className="min-h-0 flex-1 overflow-auto">
                  {stores.length === 0 ? (
                    <p className="px-4 py-8 text-center text-sm text-muted-foreground">
                      {t('chrome.storeOps.noMatch')}
                    </p>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="whitespace-nowrap">{t('tables.store')}</TableHead>
                          <TableHead className="whitespace-nowrap">{t('tables.scheduledOpen')}</TableHead>
                          <TableHead className="whitespace-nowrap">{t('tables.cameraOpen')}</TableHead>
                          <TableHead className="whitespace-nowrap">{t('tables.appOpen')}</TableHead>
                          <TableHead className="whitespace-nowrap">{t('tables.shiftOpenDelta')}</TableHead>
                          <TableHead className="whitespace-nowrap">{t('tables.scheduledClose')}</TableHead>
                          <TableHead className="whitespace-nowrap">{t('tables.cameraClose')}</TableHead>
                          <TableHead className="whitespace-nowrap">{t('tables.appClose')}</TableHead>
                          <TableHead className="whitespace-nowrap">{t('tables.status')}</TableHead>
                          <TableHead className="whitespace-nowrap">{t('tables.checklist')}</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {pagedStores.map((store, index) => {
                          const countryCode = storeCountryCode(store);
                          const previous = index > 0 ? storeCountryCode(pagedStores[index - 1]) : null;
                          const country = getCountryFlag(countryCode);
                          const groupSize = groupedStores.find((group) => group.countryCode === countryCode)?.stores.length ?? 0;
                          return (
                            <Fragment key={store.branchUid}>
                              {countryCode !== previous ? (
                                <TableRow className="bg-muted/50 hover:bg-muted/50">
                                  <TableCell colSpan={10} className="py-2">
                                    <span className="inline-flex items-center gap-2 font-medium">
                                      <span className="text-base leading-none" aria-hidden>
                                        {country.flag}
                                      </span>
                                      {country.name}
                                      <span className="text-xs font-normal text-muted-foreground">
                                        {groupSize} {groupSize === 1 ? 'branch' : 'branches'}
                                      </span>
                                    </span>
                                  </TableCell>
                                </TableRow>
                              ) : null}
                              <StoreRow store={store} onOpen={() => setDetailStore(store)} />
                            </Fragment>
                          );
                        })}
                      </TableBody>
                    </Table>
                  )}
                </div>
                <LeadsListPagination
                  page={total > 0 ? safePage : 0}
                  totalPages={totalPages}
                  total={total}
                  pageSize={pageSize}
                  isFetching={query.isFetching && !query.isLoading}
                  onPageChange={setPage}
                  onPageSizeChange={setPageSize}
                />
              </div>
              <StoreViewDayDialog
                store={detailStore}
                date={date}
                open={detailStore != null}
                onOpenChange={(open) => {
                  if (!open) setDetailStore(null);
                }}
              />
            </TabsContent>

            <TabsContent value="details" className="mt-0 flex min-h-0 flex-1 flex-col gap-4 outline-none">
              <div className="grid shrink-0 gap-4 lg:grid-cols-2">
                <section className="rounded-xl border border-border bg-card p-4">
                  <h2 className="mb-3 text-sm font-semibold">{t('chrome.storeOps.kpis')}</h2>
                  <div className="flex flex-col gap-3">
                    {data.kpis.map((kpi) => (
                      <div key={kpi.key}>
                        <div className="mb-1 flex justify-between text-xs">
                          <span>{kpi.label}</span>
                          <span className={kpiPercentClass(kpi.percent)}>{formatPercent(kpi.percent)}</span>
                        </div>
                        <Progress
                          value={kpi.percent ?? 0}
                          className={kpi.percent == null ? 'bg-muted' : undefined}
                          indicatorClassName={kpiIndicatorClass(kpi.percent)}
                        />
                      </div>
                    ))}
                  </div>
                </section>

                <section className="rounded-xl border border-border bg-card p-4">
                  <h2 className="mb-3 text-sm font-semibold">Alerts ({data.alerts.length})</h2>
                  {data.alerts.length === 0 ? (
                    <p className="text-sm text-muted-foreground">{t('chrome.storeOps.noAlerts')}</p>
                  ) : (
                    <ul className="flex max-h-56 flex-col gap-2 overflow-y-auto">
                      {data.alerts.map((alert) => (
                        <li key={`${alert.branchUid}-${alert.title}`} className="rounded-lg border border-border p-3">
                          <p className="flex items-center gap-2 text-sm font-medium">
                            {alert.severity === 'danger' ? (
                              <AlertTriangle className="size-4 text-destructive" aria-hidden />
                            ) : (
                              <Clock3 className="size-4 text-amber-600" aria-hidden />
                            )}
                            {alert.title}
                          </p>
                          <p className="mt-1 text-xs text-muted-foreground">{alert.detail}</p>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </div>
            </TabsContent>
          </>
        ) : null}

        <TabsContent value="stock-take" className="mt-0 flex min-h-0 flex-1 flex-col outline-none">
          <StockTakeTab
            date={date}
            country={country}
            region={region}
            enabled={isTokenReady && allowed && tab === 'stock-take'}
            search={stockTakeSearch}
            cycle={stockTakeCycle}
            onActiveCycleChange={setStockTakeActiveCycle}
          />
        </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}

function StoreOperationsFilterControls({
  layout,
  date,
  onDateChange,
  country,
  onCountryChange,
  countries,
  region,
  onRegionChange,
  regions,
}: {
  layout: 'row' | 'stack';
  date: string;
  onDateChange: (value: string) => void;
  country: string;
  onCountryChange: (value: string) => void;
  countries: string[];
  region: string;
  onRegionChange: (value: string) => void;
  regions: string[];
}) {
  const { t } = useTranslation('screens');
  const row = layout === 'row';
  const triggerClass = row ? FILTER_TRIGGER_CLASS : FILTER_TRIGGER_STACK;
  const today = format(new Date(), 'yyyy-MM-dd');
  const countryOptions = useMemo<SearchableOptionRow[]>(
    () => countries.map((value) => ({
      value,
      label: labelWithoutLeadingFlag(value, knownCountryFlag(value)),
      icon: countryOrPlaceNode(value),
      searchExtra: value,
    })),
    [countries],
  );
  const regionOptions = useMemo<SearchableOptionRow[]>(
    () => regions.map((value) => ({
      value,
      label: value,
      icon: countryOrPlaceNode(value),
    })),
    [regions],
  );

  return (
    <div className={row ? 'flex flex-nowrap items-center gap-2' : 'flex w-full flex-col gap-4'}>
      <div className={cn('flex min-w-0 items-center gap-1', !row && 'w-full')}>
        <SearchableOptionListPicker
          selectedValue={country}
          onValueChange={onCountryChange}
          options={countryOptions}
          allOptionValue={ALL_FILTER}
          placeholderLabelWhenAll="All countries"
          searchPlaceholder="Search countries…"
          emptyMessage="No country found."
          triggerIcon={allCountriesFlagNode()}
          triggerClassName={triggerClass}
        />
        {country !== ALL_FILTER ? (
          <ClearFilterButton label={t('chrome.lists.clearCountryFilter')} onClick={() => onCountryChange(ALL_FILTER)} />
        ) : null}
      </div>

      <div className={cn('flex min-w-0 items-center gap-1', !row && 'w-full')}>
        <SearchableOptionListPicker
          selectedValue={region}
          onValueChange={onRegionChange}
          options={regionOptions}
          allOptionValue={ALL_FILTER}
          placeholderLabelWhenAll="All regions"
          searchPlaceholder="Search regions…"
          emptyMessage="No region found."
          triggerIcon={<MapPinned className="size-4 shrink-0" />}
          triggerClassName={triggerClass}
        />
        {region !== ALL_FILTER ? (
          <ClearFilterButton label={t('chrome.lists.clearRegionFilter')} onClick={() => onRegionChange(ALL_FILTER)} />
        ) : null}
      </div>

      <PeriodPicker
        layout={layout}
        value={date}
        onChange={onDateChange}
        showClear={date !== today}
        onClear={() => onDateChange(today)}
      />
    </div>
  );
}

function PeriodPicker({
  layout,
  value,
  onChange,
  showClear,
  onClear,
}: {
  layout: 'row' | 'stack';
  value: string;
  onChange: (value: string) => void;
  showClear: boolean;
  onClear: () => void;
}) {
  const { t } = useTranslation('screens');
  const [open, setOpen] = useState(false);
  const selected = parseFlexibleDate(value) ?? undefined;
  const range = defaultDateRange();
  const row = layout === 'row';
  const triggerLabel = formatIsoToDisplay(value) || 'Period';

  return (
    <div className={cn('flex min-w-0 items-center gap-1', !row && 'w-full')}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            role="combobox"
            aria-expanded={open}
            aria-label={t('chrome.storeOps.period')}
            title={triggerLabel}
            className={cn(
              reportsFilterSelectTriggerClass,
              'justify-between font-normal',
              row ? FILTER_TRIGGER_CLASS : FILTER_TRIGGER_STACK,
            )}
          >
            <span className="flex min-w-0 flex-1 items-center gap-2">
              <CalendarIcon className="size-4 shrink-0 text-muted-foreground" />
              <span className="truncate">{triggerLabel}</span>
            </span>
            <ChevronsUpDown className="ml-1 size-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className={cn('w-auto p-3', reportsFilterPortalHighZ)} align="start">
          <Calendar
            mode="single"
            captionLayout="dropdown"
            selected={selected}
            defaultMonth={selected ?? range.defaultMonth}
            startMonth={range.startMonth}
            endMonth={range.endMonth}
            onSelect={(next) => {
              if (!next) return;
              onChange(toIsoDateString(next));
              setOpen(false);
            }}
          />
        </PopoverContent>
      </Popover>
      {showClear ? <ClearFilterButton label={t('chrome.storeOps.resetToToday')} onClick={onClear} /> : null}
    </div>
  );
}

function ClearFilterButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded p-0.5 hover:bg-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-ring [&_svg]:pointer-events-auto"
      aria-label={label}
    >
      <XIcon className="size-4 text-muted-foreground" />
    </button>
  );
}

function StockTakeFilterExtras({
  search,
  onSearchChange,
  activeCycle,
  onCycleChange,
  compact = false,
}: {
  search: string;
  onSearchChange: (value: string) => void;
  activeCycle: 1 | 2 | 3;
  onCycleChange: (value: 1 | 2 | 3) => void;
  compact?: boolean;
}) {
  return (
    <div
      className={cn(
        'flex min-w-0 flex-nowrap items-center gap-2',
        compact ? 'min-w-0 flex-1' : 'w-full flex-1',
      )}
    >
      <div className={cn('relative min-w-0 flex-1', compact && 'max-w-xs')}>
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Search branch name or code"
          className="h-9 min-w-[8rem] pl-9"
          aria-label="Search branches"
        />
      </div>
      <div className="flex shrink-0 flex-nowrap items-center gap-2">
        {([1, 2, 3] as const).map((value) => (
          <Button
            key={value}
            type="button"
            variant={activeCycle === value ? 'default' : 'outline'}
            className="h-9 shrink-0"
            onClick={() => onCycleChange(value)}
          >
            Cycle {value}
          </Button>
        ))}
      </div>
    </div>
  );
}

function FeaturesButton({ onClick }: { onClick: () => void }) {
  const { t } = useTranslation('screens');
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-9 shrink-0 border-border bg-background text-foreground hover:bg-accent"
          onClick={onClick}
          aria-label="Key features and controls"
        >
          <Info className="size-4" />
        </Button>
      </TooltipTrigger>
      <TooltipContent>{t('chrome.storeOps.keyFeaturesControls')}</TooltipContent>
    </Tooltip>
  );
}

function FeaturesDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useTranslation('screens');
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="md:max-w-md">
        <DialogHeader>
          <DialogTitle>{t('chrome.storeOps.keyFeaturesControlsTitle')}</DialogTitle>
          <DialogDescription>
            {t('chrome.storeOps.keyFeaturesDescription')}
          </DialogDescription>
        </DialogHeader>
        <ul className="flex flex-col gap-3">
          {FEATURES.map((feature) => (
            <li key={feature.titleKey}>
              <p className="text-sm font-medium">{t(feature.titleKey)}</p>
              <p className="text-xs text-muted-foreground">{t(feature.bodyKey)}</p>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}

function SummaryCard({
  label,
  value,
  hint,
  active,
  onClick,
}: {
  label: string;
  value: string;
  hint?: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'rounded-xl border border-border bg-card p-3 text-left transition-shadow',
        'hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        active && 'ring-2 ring-violet-600',
      )}
    >
      <p className="text-2xl font-semibold">{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
      {hint ? <p className="text-xs font-medium">{hint}</p> : null}
    </button>
  );
}

/** Scheduled vs camera open/close cell — VieW is source of truth when mapped. */
function formatDeltaMinutes(deltaMinutes: number | null | undefined): string | null {
  if (deltaMinutes == null) return null;
  if (deltaMinutes === 0) return 'on time';
  if (deltaMinutes > 0) return `+${deltaMinutes}m`;
  return `${deltaMinutes}m`;
}

/** Negative deltas are early/good (green); zero or late are red. */
function deltaToneClass(deltaMinutes: number | null | undefined): string | undefined {
  if (deltaMinutes == null) return undefined;
  if (deltaMinutes < 0) return 'font-medium text-emerald-600 dark:text-emerald-400';
  return 'font-medium text-red-600 dark:text-red-400';
}

function CameraTimeCell({
  camera,
  scheduled,
  source,
  sourceLabel,
  deltaMinutes,
  late,
}: {
  camera: string | null | undefined;
  scheduled: string | null | undefined;
  source?: 'view' | 'staff' | null;
  sourceLabel?: string | null;
  deltaMinutes?: number | null;
  late?: boolean;
}) {
  if (!camera) return <span className="text-muted-foreground">—</span>;
  const deltaLabel = formatDeltaMinutes(deltaMinutes);
  const label =
    sourceLabel?.trim() ||
    (source === 'view' ? 'VieW camera' : source === 'staff' ? 'Staff app' : null);
  return (
    <span className="inline-flex flex-col gap-0.5">
      <span className="inline-flex flex-wrap items-center gap-1.5">
        {source === 'view' ? <Camera className="size-3.5 text-muted-foreground" aria-hidden /> : null}
        <span className={cn(late ? 'font-medium text-amber-700 dark:text-amber-400' : undefined)}>{camera}</span>
        {label ? (
          <span className="rounded bg-muted px-1 py-0.5 text-[10px] font-medium text-muted-foreground">
            {label}
          </span>
        ) : null}
      </span>
      {deltaLabel && scheduled ? (
        <span className={cn('text-[10px]', deltaToneClass(deltaMinutes) ?? 'text-muted-foreground')}>
          vs {scheduled} · {deltaLabel}
        </span>
      ) : null}
    </span>
  );
}

function formatCameraInstant(iso: string | null | undefined, timezone: string | null | undefined): string | null {
  if (!iso) return null;
  try {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return null;
    const tz = timezone?.trim() || 'Africa/Johannesburg';
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: tz,
    }).format(date);
  } catch {
    return iso;
  }
}

function DetailItem({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div className="min-w-0">
      <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="truncate text-sm text-foreground">{value?.trim() || '—'}</p>
    </div>
  );
}

function ShiftOpenDeltaCell({
  shiftStart,
  deltaMinutes,
}: {
  shiftStart: string | null | undefined;
  deltaMinutes: number | null | undefined;
}) {
  const deltaLabel = formatDeltaMinutes(deltaMinutes);
  if (!shiftStart && deltaLabel == null) return <span className="text-muted-foreground">—</span>;
  return (
    <span className="inline-flex flex-col gap-0.5">
      <span className={cn(deltaToneClass(deltaMinutes))}>{deltaLabel ?? '—'}</span>
      {shiftStart ? (
        <span className="text-[10px] text-muted-foreground">shift {shiftStart}</span>
      ) : null}
    </span>
  );
}

function StoreRow({
  store,
  onOpen,
}: {
  store: StoreOperationsStore;
  onOpen: () => void;
}) {
  const label = getBranchDisplayLabel({ name: store.name, alias: store.alias });
  const flag = store.country.trim() ? getCountryFlag(store.country).flag : '🌍';
  const tone = openingTone(store);
  const sourceLabel = store.cameraSourceLabel ?? null;

  return (
    <TableRow
      className="cursor-pointer"
      onClick={onOpen}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onOpen();
        }
      }}
      tabIndex={0}
      aria-haspopup="dialog"
    >
      <TableCell className="max-w-[14rem] font-medium">
        <span className="inline-flex max-w-full items-center gap-2">
          <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          <span className="shrink-0 text-base leading-none" aria-hidden>
            {flag}
          </span>
          <span className="truncate" title={store.country ? `${label || store.name} · ${store.country}` : store.name}>
            {label || store.name}
          </span>
        </span>
      </TableCell>
      <TableCell className="whitespace-nowrap text-muted-foreground">{store.scheduledOpen ?? '—'}</TableCell>
      <TableCell className="whitespace-nowrap">
        <CameraTimeCell
          camera={store.cameraOpen ?? store.actualOpen}
          scheduled={store.scheduledOpen}
          source={store.openCloseSource}
          sourceLabel={sourceLabel}
          deltaMinutes={store.openDeltaMinutes}
          late={store.openedLate}
        />
      </TableCell>
      <TableCell className="whitespace-nowrap">{store.appOpen ?? '—'}</TableCell>
      <TableCell className="whitespace-nowrap">
        <ShiftOpenDeltaCell shiftStart={store.shiftStart} deltaMinutes={store.shiftOpenDeltaMinutes} />
      </TableCell>
      <TableCell className="whitespace-nowrap text-muted-foreground">{store.scheduledClose ?? '—'}</TableCell>
      <TableCell className="whitespace-nowrap">
        <CameraTimeCell
          camera={store.cameraClose ?? store.actualClose}
          scheduled={store.scheduledClose}
          source={store.openCloseSource}
          sourceLabel={sourceLabel}
        />
      </TableCell>
      <TableCell className="whitespace-nowrap">{store.appClose ?? '—'}</TableCell>
      <TableCell className="whitespace-nowrap">
        <Badge variant="outline" className={cn('border-transparent', statusPillClass(tone))}>
          {STATUS_LABEL[store.status] ?? store.status}
        </Badge>
      </TableCell>
      <TableCell className="whitespace-nowrap">{store.checklistPercent}%</TableCell>
    </TableRow>
  );
}

function StoreViewDayDialog({
  store,
  date,
  open,
  onOpenChange,
}: {
  store: StoreOperationsStore | null;
  date: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const label = store
    ? getBranchDisplayLabel({ name: store.name, alias: store.alias }) || store.name
    : '';
  const detailQuery = useStoreViewDayDetail(store?.branchUid ?? null, date, open && store != null);
  const detail = detailQuery.data ?? null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90vh] w-[min(96vw,72rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-6xl">
        <DialogHeader className="shrink-0 border-b border-border px-6 py-4 text-left">
          <DialogTitle className="flex items-center gap-2 text-lg">
            <Camera className="size-4 text-muted-foreground" aria-hidden />
            {label || 'Store detail'}
          </DialogTitle>
          <DialogDescription>
            Camera open/close for {date}
            {detail?.viewBranchId ? ` · VieW branch ${detail.viewBranchName || detail.viewBranchId}` : ''}
          </DialogDescription>
        </DialogHeader>

        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
          {detailQuery.isLoading ? (
            <div className="flex justify-center py-16">
              <LoadingSpinner />
            </div>
          ) : detailQuery.isError ? (
            <QueryErrorBanner
              message={getQueryErrorMessage(
                detailQuery.error,
                'Could not load VieW store detail. Try again.',
              )}
              onRetry={() => void detailQuery.refetch()}
            />
          ) : detail ? (
            <ViewDayDetailBody detail={detail} fallback={store} />
          ) : store ? (
            <ViewDayDetailBody detail={null} fallback={store} />
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function ViewDayDetailBody({
  detail,
  fallback,
}: {
  detail: StoreViewDayDetail | null;
  fallback: StoreOperationsStore | null;
}) {
  const branchName = detail?.branchName ?? fallback?.name ?? '—';
  const displayName =
    detail?.alias ||
    fallback?.alias ||
    getBranchDisplayLabel({ name: fallback?.name ?? '', alias: fallback?.alias }) ||
    branchName;
  const timezone = detail?.timezone ?? fallback?.timezone ?? null;
  const openDelta = formatDeltaMinutes(detail?.openDeltaMinutes ?? fallback?.openDeltaMinutes);
  const sourceLabel =
    detail?.cameraSourceLabel ??
    fallback?.cameraSourceLabel ??
    (detail?.openCloseSource === 'view' || fallback?.openCloseSource === 'view'
      ? 'VieW camera'
      : null);

  const cameraOpenLabel =
    [
      detail?.cameraOpen ?? fallback?.cameraOpen ?? fallback?.actualOpen,
      formatCameraInstant(detail?.cameraOpenedAt ?? fallback?.cameraOpenedAt, timezone),
    ]
      .filter(Boolean)
      .join(' · ') || 'No entry yet';
  const cameraCloseLabel =
    [
      detail?.cameraClose ?? fallback?.cameraClose ?? fallback?.actualClose,
      formatCameraInstant(detail?.cameraClosedAt ?? fallback?.cameraClosedAt, timezone),
    ]
      .filter(Boolean)
      .join(' · ') || '—';
  const footfallLabel =
    detail?.enteredCount != null || detail?.leftCount != null
      ? `Entered ${detail?.enteredCount ?? '—'} · Left ${detail?.leftCount ?? '—'}`
      : '—';
  const identityLabel = detail
    ? detail.anyPersonIdentified
      ? 'Identified on at least one camera event'
      : detail.enrolledPeopleCount > 0
        ? `Not identified (enrolled people: ${detail.enrolledPeopleCount})`
        : 'Not identified — no enrolled people in VieW'
    : '—';

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-border bg-muted/30 p-3">
          <p className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
            <Camera className="size-3.5" aria-hidden />
            Camera open
          </p>
          <p className="mt-1 text-sm font-medium text-foreground">{cameraOpenLabel}</p>
          <p className="text-xs text-muted-foreground">
            Scheduled {detail?.scheduledOpen ?? fallback?.scheduledOpen ?? '—'}
            {openDelta ? ` · ${openDelta}` : ''}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-muted/30 p-3">
          <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Camera close</p>
          <p className="mt-1 text-sm font-medium text-foreground">{cameraCloseLabel}</p>
          <p className="text-xs text-muted-foreground">
            Scheduled {detail?.scheduledClose ?? fallback?.scheduledClose ?? '—'}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-muted/30 p-3">
          <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Footfall</p>
          <p className="mt-1 text-sm font-medium text-foreground">{footfallLabel}</p>
          <p className="text-xs text-muted-foreground">App open {detail?.appOpen ?? fallback?.appOpen ?? '—'}</p>
        </div>
        <div className="rounded-xl border border-border bg-muted/30 p-3">
          <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Person</p>
          <p className="mt-1 text-sm font-medium text-foreground">{identityLabel}</p>
          <p className="text-xs text-muted-foreground">{sourceLabel ?? 'Camera source'}</p>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <DetailItem label="Branch" value={branchName} />
        <DetailItem label="Display name" value={displayName} />
        <DetailItem
          label="Region"
          value={[fallback?.region, fallback?.country].filter(Boolean).join(' · ') || null}
        />
        <DetailItem label="Timezone" value={timezone} />
        <DetailItem label="Scheduled open" value={detail?.scheduledOpen ?? fallback?.scheduledOpen} />
        <DetailItem
          label="Camera open"
          value={
            [
              detail?.cameraOpen ?? fallback?.cameraOpen ?? fallback?.actualOpen,
              formatCameraInstant(
                detail?.cameraOpenedAt ?? fallback?.cameraOpenedAt,
                timezone,
              ),
            ]
              .filter(Boolean)
              .join(' · ') || null
          }
        />
        <DetailItem label="App open" value={detail?.appOpen ?? fallback?.appOpen} />
        <DetailItem
          label="Open vs schedule"
          value={
            openDelta && (detail?.scheduledOpen ?? fallback?.scheduledOpen)
              ? `${openDelta} (scheduled ${detail?.scheduledOpen ?? fallback?.scheduledOpen})`
              : openDelta
          }
        />
        <DetailItem label="Scheduled close" value={detail?.scheduledClose ?? fallback?.scheduledClose} />
        <DetailItem
          label="Camera close"
          value={
            [
              detail?.cameraClose ?? fallback?.cameraClose ?? fallback?.actualClose,
              formatCameraInstant(
                detail?.cameraClosedAt ?? fallback?.cameraClosedAt,
                timezone,
              ),
            ]
              .filter(Boolean)
              .join(' · ') || null
          }
        />
        <DetailItem label="App close" value={detail?.appClose ?? fallback?.appClose} />
        <DetailItem label="Open/close source" value={sourceLabel} />
        <DetailItem label="VieW branch id" value={detail?.viewBranchId ?? fallback?.viewBranchId} />
        <DetailItem label="VieW branch name" value={detail?.viewBranchName} />
        <DetailItem
          label="Footfall"
          value={
            detail?.enteredCount != null || detail?.leftCount != null
              ? `Entered ${detail?.enteredCount ?? '—'} · Left ${detail?.leftCount ?? '—'}`
              : null
          }
        />
        <DetailItem
          label="Person identity"
          value={
            detail
              ? detail.anyPersonIdentified
                ? 'Identified on at least one camera event'
                : detail.enrolledPeopleCount > 0
                  ? `Not identified (enrolled people: ${detail.enrolledPeopleCount})`
                  : 'Not identified — no enrolled people in VieW'
              : null
          }
        />
        <DetailItem
          label="Status"
          value={STATUS_LABEL[detail?.status ?? fallback?.status ?? ''] ?? detail?.status ?? fallback?.status}
        />
        <DetailItem
          label="Checklist"
          value={`${detail?.checklistPercent ?? fallback?.checklistPercent ?? 0}%`}
        />
        <DetailItem
          label="Cameras"
          value={detail?.cameras?.length ? detail.cameras.join(', ') : null}
        />
        {detail?.viewBranchId ? (
          <div className="sm:col-span-2">
            <Link
              href="/iot/cameras"
              className="text-xs font-medium text-primary underline-offset-2 hover:underline"
            >
              Open cameras — live / HD / enrollment
            </Link>
          </div>
        ) : null}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <ViewEventCard
          title="Open"
          event={detail?.openEvent ?? null}
          timezone={timezone}
          accent="open"
        />
        <ViewEventCard
          title="Close"
          event={detail?.closeEvent ?? null}
          timezone={timezone}
          accent="close"
        />
      </div>

      {detail?.recentEvents?.length ? (
        <div className="space-y-3">
          <h3 className="text-sm font-semibold">Day progression</h3>
          <Carousel
            opts={{ loop: false, align: 'start' }}
            className="w-full px-12"
          >
            <CarouselContent>
              {detail.recentEvents.map((event) => {
                const accent =
                  event.id === detail.openEvent?.id
                    ? 'open'
                    : event.id === detail.closeEvent?.id
                      ? 'close'
                      : 'default';
                const title =
                  accent === 'open'
                    ? 'Open'
                    : accent === 'close'
                      ? 'Close'
                      : 'Day progression';
                return (
                  <CarouselItem
                    key={event.id}
                    className="basis-[85%] sm:basis-1/2 lg:basis-1/3"
                  >
                    <ViewEventCard
                      title={title}
                      event={event}
                      timezone={timezone}
                      compact
                      accent={accent}
                    />
                  </CarouselItem>
                );
              })}
            </CarouselContent>
            <CarouselPrevious />
            <CarouselNext />
          </Carousel>
        </div>
      ) : null}
    </div>
  );
}

function ViewEventCard({
  title,
  event,
  timezone,
  compact = false,
  accent = 'default',
}: {
  title: string;
  event: ViewDayEvent | null;
  timezone: string | null | undefined;
  compact?: boolean;
  accent?: 'open' | 'close' | 'default';
}) {
  const { t } = useTranslation('screens');
  const setBaseline = useCreateBaselineFromEventMutation();
  const borderClass =
    accent === 'open'
      ? 'border-emerald-500'
      : accent === 'close'
        ? 'border-red-500'
        : 'border-border';
  const baselineKind =
    accent === 'close' ? 'door_closed' : accent === 'open' ? 'door_open' : null;
  const canSetBaseline =
    Boolean(event?.id && event.snapshot) && baselineKind != null && !compact;

  return (
    <div className={cn('overflow-hidden rounded-xl border bg-card', borderClass)}>
      <div className="border-b border-border px-3 py-2">
        <p className="text-sm font-medium">{title}</p>
        {event ? (
          <p className="text-xs text-muted-foreground">
            {formatCameraInstant(event.occurredAt, timezone) ?? event.occurredAt}
            {event.confidence != null ? ` · confidence ${(event.confidence * 100).toFixed(0)}%` : ''}
          </p>
        ) : (
          <p className="text-xs text-muted-foreground">No VieW event for this day</p>
        )}
      </div>
      {event?.snapshot?.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- signed GCS URL
        <img
          src={event.snapshot.imageUrl}
          alt={`${title} snapshot`}
          className={cn('w-full bg-muted object-cover', compact ? 'h-36' : 'h-56')}
        />
      ) : (
        <div
          className={cn(
            'flex items-center justify-center bg-muted text-xs text-muted-foreground',
            compact ? 'h-36' : 'h-56',
          )}
        >
          No snapshot
        </div>
      )}
      <div className="space-y-1 px-3 py-2 text-xs">
        <p>
          <span className="text-muted-foreground">Person identified: </span>
          {event == null
            ? '—'
            : event.personIdentified
              ? event.personName
                ? `Yes · ${event.personName}`
                : 'Yes'
              : 'No'}
        </p>
        {event?.faceSimilarityScore != null ? (
          <p>
            <span className="text-muted-foreground">Face match: </span>
            {(event.faceSimilarityScore * 100).toFixed(0)}%
          </p>
        ) : null}
        {event?.id ? (
          <p className="truncate">
            <span className="text-muted-foreground">Event id: </span>
            {event.id}
          </p>
        ) : null}
        {canSetBaseline && event && baselineKind ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="mt-2 h-8 w-full"
            disabled={setBaseline.isPending}
            onClick={() =>
              setBaseline.mutate({ eventId: event.id, kind: baselineKind })
            }
          >
            {baselineKind === 'door_closed'
              ? t('pages.cameras.baselines.setClose')
              : t('pages.cameras.baselines.setOpen')}
          </Button>
        ) : null}
      </div>
    </div>
  );
}

/** Clicking the active card, or Total Stores, clears the table filter. */
export function nextCardFilter(current: StoreCardFilter, next: StoreCardFilter): StoreCardFilter {
  if (next === 'all' || current === next) return 'all';
  return next;
}

export function storeMatchesCard(store: StoreOperationsStore, filter: StoreCardFilter): boolean {
  switch (filter) {
    case 'all':
      return true;
    case 'opened_on_time':
      return Boolean(store.cameraOpen ?? store.actualOpen) && !store.openedLate;
    case 'late':
      return store.openedLate;
    case 'missed':
      return store.status === 'missed';
    case 'closed_on_time': {
      const cameraClose = store.cameraClose ?? store.actualClose;
      return (
        store.status === 'closed' &&
        cameraClose != null &&
        store.scheduledClose != null &&
        cameraClose <= store.scheduledClose
      );
    }
    case 'checklists':
      return store.checklistPercent === 100;
    default: {
      const unreachable: never = filter;
      return unreachable;
    }
  }
}

/** Missed is red. Opened stores use early, on time, or late. */
export function openingTone(store: StoreOperationsStore): OpeningTone {
  const cameraOpen = store.cameraOpen ?? store.actualOpen;
  if (store.status === 'missed') return 'missed';
  if (store.openedLate) return 'late';
  if (cameraOpen && store.scheduledOpen && cameraOpen < store.scheduledOpen) return 'early';
  if (cameraOpen) return 'on_time';
  return 'neutral';
}

export function statusPillClass(tone: OpeningTone): string {
  switch (tone) {
    case 'missed':
      return 'bg-red-600 text-white';
    case 'late':
      return 'bg-amber-500 text-white';
    case 'early':
    case 'on_time':
      return 'bg-emerald-600 text-white';
    case 'neutral':
      return 'border-border bg-transparent text-muted-foreground';
    default: {
      const unreachable: never = tone;
      return unreachable;
    }
  }
}

/** Red under 50, green at 50 and above. Null stays on the neutral track. */
export function kpiIndicatorClass(percent: number | null): string | undefined {
  if (percent == null) return 'bg-muted-foreground/25';
  return percent >= 50 ? 'bg-emerald-500' : 'bg-red-500';
}

export function kpiPercentClass(percent: number | null): string | undefined {
  if (percent == null) return undefined;
  return percent >= 50 ? 'font-medium text-emerald-600' : 'font-medium text-red-600';
}

function formatPercent(value: number | null): string {
  if (value == null) return 'No data';
  return `${value}%`;
}
