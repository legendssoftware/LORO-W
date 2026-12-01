'use client';

import { useEffect, useMemo, useState } from 'react';
import { ClipboardCheck, HeartPulse, LayoutDashboard, Sparkles, TrendingUp } from 'lucide-react';
import { useBranches, useSessionSync, useTokenReady } from '@/api/hooks';
import {
  usePulseCorrelations,
  usePulseDaily,
  usePulseExecutive,
  usePulseInsights,
  usePulsePeople,
  usePulseTrends,
} from '@/api/hooks/use-pulse';
import { WellbeingTrendsPanel } from './components/wellbeing-trends-panel';
import type { PulseNamedPerson } from '@/api/types/pulse';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { canAccessWellbeingDashboard } from '@/lib/access';
import { appPageMainClass, appPageScrollWrapClass } from '@/lib/page-shell';
import { cn } from '@/lib/utils';
import { ReportsDashboardToolbar } from '@/app/reports/components/reports-dashboard-toolbar';
import { useReportsDateRange } from '@/app/reports/lib/use-reports-date-range';
import { normalizeBranchCountryCodeForGrouping } from '@/lib/utils/country-flags';
import { WellbeingRadialIndex } from './components/wellbeing-radial-index';
import { indexLabelKey, PULSE_TONE_STYLES } from './lib/pulse-tone';
import {
  WellbeingBranchCountrySections,
  WellbeingNamedCountrySections,
} from './components/wellbeing-country-sections';
import { WellbeingContactFeedbackForm } from './components/wellbeing-contact-feedback-form';
import { useTranslation } from 'react-i18next';

const tabListClass =
  'mb-4 h-auto w-full justify-start gap-0 rounded-none bg-transparent p-0 text-muted-foreground';
const tabTriggerClass = cn(
  'relative inline-flex h-auto items-center gap-2 rounded-none border-0 border-b-2 border-transparent',
  'bg-transparent px-3 pb-2.5 pt-1.5 text-sm font-medium text-muted-foreground shadow-none',
  'data-[state=active]:border-violet-600 data-[state=active]:bg-transparent data-[state=active]:text-foreground'
);

function mergeAdminPeople(support: PulseNamedPerson[], highRisk: PulseNamedPerson[]): PulseNamedPerson[] {
  const merged = new Map<number, PulseNamedPerson>();
  for (const person of support) merged.set(person.ownerUid, person);
  for (const person of highRisk) {
    const existing = merged.get(person.ownerUid);
    merged.set(
      person.ownerUid,
      existing
        ? {
            ...existing,
            riskReason: person.riskReason ?? existing.riskReason,
            contactFeedback: existing.contactFeedback ?? person.contactFeedback,
          }
        : person
    );
  }
  return [...merged.values()];
}

function KpiCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border/60 bg-muted/20 p-3">
      <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-1 text-sm font-semibold tabular-nums text-foreground">{value}</p>
    </div>
  );
}

const LEGEND_TONES = ['good', 'warn', 'bad'] as const;

function ToneLegend() {
  const { t } = useTranslation('screens');
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
      {LEGEND_TONES.map((tone) => (
        <span key={tone} className="inline-flex items-center gap-1.5">
          <span className={cn('size-2 rounded-full', PULSE_TONE_STYLES[tone].dot)} />
          {t(PULSE_TONE_STYLES[tone].captionKey)}
        </span>
      ))}
      <span>{t('chrome.wellbeing.burnoutInvertedNote')}</span>
    </div>
  );
}

function translateBurnoutRisk(value: string | undefined, t: (key: string) => string): string {
  if (!value) return t('chrome.wellbeing.riskLow');
  const normalized = value.trim().toLowerCase();
  if (normalized === 'low') return t('chrome.wellbeing.riskLow');
  if (normalized === 'medium') return t('chrome.wellbeing.riskMedium');
  if (normalized === 'high') return t('chrome.wellbeing.riskHigh');
  return value;
}

export function WellbeingContent() {
  const { t } = useTranslation('screens');
  const { isTokenReady } = useTokenReady();
  const { backendUserData } = useSessionSync();
  const allowed = canAccessWellbeingDashboard(backendUserData?.accessLevel);
  const range = useReportsDateRange();
  const [branchId, setBranchId] = useState('all');
  const [country, setCountry] = useState('all');
  const [tab, setTab] = useState('today');
  const [focusOwnerUid, setFocusOwnerUid] = useState<number | null>(null);
  const branches = useBranches({ enabled: isTokenReady && allowed });
  const branchUid = branchId && branchId !== 'all' ? Number(branchId) : undefined;
  const countryParam = country !== 'all' ? country : undefined;
  const daily = usePulseDaily(
    { date: range.to, branchUid, country: countryParam },
    isTokenReady && allowed && (tab === 'today' || tab === 'admin')
  );
  const roster = usePulsePeople(
    { from: range.from, to: range.to, branchUid, country: countryParam },
    isTokenReady && allowed && tab === 'today'
  );
  const insights = usePulseInsights(
    { from: range.from, to: range.to, branchUid, country: countryParam },
    isTokenReady && allowed && tab === 'insights'
  );
  const executive = usePulseExecutive(
    { from: range.from, to: range.to, branchUid, country: countryParam },
    isTokenReady && allowed && tab === 'executive'
  );
  const correlations = usePulseCorrelations(
    { from: range.from, to: range.to, branchUid, country: countryParam },
    isTokenReady && allowed && tab === 'correlations'
  );
  const trends = usePulseTrends(
    { from: range.from, to: range.to, branchUid, country: countryParam },
    isTokenReady && allowed && tab === 'trends'
  );

  const branchOptions = useMemo(() => {
    const list = branches.data ?? [];
    if (!countryParam) return list;
    return list.filter((branch) => normalizeBranchCountryCodeForGrouping(branch) === countryParam);
  }, [branches.data, countryParam]);

  useEffect(() => {
    if (branchId === 'all') return;
    const stillVisible = branchOptions.some((branch) => String(branch.uid) === branchId);
    if (!stillVisible) setBranchId('all');
  }, [branchId, branchOptions]);

  const adminPeople = useMemo(
    () => mergeAdminPeople(daily.data?.supportQueue ?? [], daily.data?.highRisk ?? []),
    [daily.data?.supportQueue, daily.data?.highRisk]
  );

  useEffect(() => {
    if (tab !== 'admin' || focusOwnerUid == null) return;
    document.getElementById(`wellbeing-admin-person-${focusOwnerUid}`)?.scrollIntoView({
      behavior: 'smooth',
      block: 'center',
    });
  }, [tab, focusOwnerUid, adminPeople]);

  if (!allowed) {
    return (
      <div className={appPageScrollWrapClass}>
        <main className={appPageMainClass}>
          <p className="text-sm text-muted-foreground">{t('chrome.wellbeing.accessDenied')}</p>
        </main>
      </div>
    );
  }

  return (
    <div className={appPageScrollWrapClass} data-slot="wellbeing-page">
      <main className={cn(appPageMainClass, 'flex min-h-0 flex-1 flex-col')}>
        <div className="mb-6 flex shrink-0 flex-col gap-1" data-tour="wellbeing-page-header">
          <h1 className="text-xl font-semibold text-foreground sm:text-2xl">{t('pages.wellbeing.title')}</h1>
          <p className="text-xs text-muted-foreground sm:text-sm">
            {t('pages.wellbeing.description')}
          </p>
        </div>
        <div data-tour="wellbeing-toolbar">
        <ReportsDashboardToolbar
          startDate={range.startDate}
          endDate={range.endDate}
          onRangeChange={range.setRange}
          showDimensionFilters
          branches={branchOptions}
          selectedBranchId={branchId}
          onBranchChange={setBranchId}
          selectedCountry={country}
          onCountryChange={setCountry}
        />
        </div>
        <Tabs value={tab} onValueChange={setTab} className="mt-4 flex min-h-0 flex-1 flex-col">
          <TabsList className={tabListClass} data-tour="wellbeing-tabs">
            <TabsTrigger value="today" className={tabTriggerClass}>
              <LayoutDashboard className="size-4" /> {t('chrome.wellbeing.tabs.today')}
            </TabsTrigger>
            <TabsTrigger value="insights" className={tabTriggerClass} data-tour="wellbeing-tab-insights">
              <Sparkles className="size-4" /> {t('chrome.wellbeing.tabs.insights')}
            </TabsTrigger>
            <TabsTrigger value="trends" className={tabTriggerClass} data-tour="wellbeing-tab-trends">
              <TrendingUp className="size-4" /> {t('chrome.wellbeing.tabs.trends')}
            </TabsTrigger>
            <TabsTrigger value="executive" className={tabTriggerClass} data-tour="wellbeing-tab-executive">
              <HeartPulse className="size-4" /> {t('chrome.wellbeing.tabs.executive')}
            </TabsTrigger>
            <TabsTrigger value="correlations" className={tabTriggerClass} data-tour="wellbeing-tab-correlations">
              <TrendingUp className="size-4" /> {t('chrome.wellbeing.tabs.correlations')}
            </TabsTrigger>
            <TabsTrigger value="admin" className={tabTriggerClass} data-tour="wellbeing-tab-admin">
              <ClipboardCheck className="size-4" /> {t('chrome.wellbeing.tabs.admin')}
            </TabsTrigger>
          </TabsList>
          <TabsContent value="today" className="space-y-6" data-tour="wellbeing-today">
            {daily.isLoading ? (
              <Skeleton className="h-24 w-full" />
            ) : (
              <>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <KpiCard
                    label={t('chrome.wellbeing.kpis.employeesCheckedIn')}
                    value={String(daily.data?.kpis.employeesCheckedIn ?? 0)}
                  />
                  <KpiCard
                    label={t('chrome.wellbeing.kpis.morningMood')}
                    value={daily.data?.kpis.morningMoodScore != null ? `${daily.data.kpis.morningMoodScore} / 10` : '—'}
                  />
                  <KpiCard
                    label={t('chrome.wellbeing.kpis.eveningMood')}
                    value={daily.data?.kpis.eveningMoodScore != null ? `${daily.data.kpis.eveningMoodScore} / 10` : '—'}
                  />
                  <KpiCard
                    label={t('chrome.wellbeing.kpis.dailyChange')}
                    value={daily.data?.kpis.dailyChange != null ? String(daily.data.kpis.dailyChange) : '—'}
                  />
                  <KpiCard
                    label={t('chrome.wellbeing.kpis.supportRequests')}
                    value={String(daily.data?.kpis.supportRequests ?? 0)}
                  />
                  <KpiCard
                    label={t('chrome.wellbeing.kpis.highRisk')}
                    value={String(daily.data?.kpis.highRiskEmployees ?? 0)}
                  />
                  <KpiCard
                    label={t('chrome.wellbeing.kpis.burnoutRisk')}
                    value={translateBurnoutRisk(daily.data?.kpis.burnoutRisk, t)}
                  />
                  <KpiCard
                    label={t('chrome.wellbeing.kpis.confidentialCount')}
                    value={String(daily.data?.confidentialSupportCount ?? 0)}
                  />
                </div>
                <section className="space-y-2">
                  <h3 className="text-sm font-semibold">{t('chrome.wellbeing.branchComparison')}</h3>
                  <WellbeingBranchCountrySections
                    rows={daily.data?.branches ?? []}
                    people={roster.data?.people ?? []}
                  />
                </section>
                <WellbeingNamedCountrySections
                  title={t('chrome.wellbeing.supportQueue')}
                  rows={daily.data?.supportQueue ?? []}
                />
                <WellbeingNamedCountrySections
                  title={t('chrome.wellbeing.actionRequired')}
                  rows={daily.data?.highRisk ?? []}
                  renderFooter={(person) => (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="mt-3"
                      onClick={() => {
                        setFocusOwnerUid(person.ownerUid);
                        setTab('admin');
                      }}
                    >
                      {t('chrome.wellbeing.recordOutcome')}
                    </Button>
                  )}
                />
              </>
            )}
          </TabsContent>
          <TabsContent value="insights" className="space-y-4" data-tour="wellbeing-insights">
            {insights.isLoading ? (
              <Skeleton className="h-40 w-full" />
            ) : (
              <>
                <p className="text-xs text-muted-foreground">{insights.data?.disclaimer}</p>
                <Badge variant="outline">
                  {insights.data?.source === 'gemini'
                    ? t('chrome.wellbeing.aiInsights')
                    : t('chrome.wellbeing.deterministic')}
                </Badge>
                {(insights.data?.items ?? []).map((item) => (
                  <div
                    key={item.title}
                    className={cn(
                      'rounded-lg border p-3',
                      item.severity === 'positive' && 'border-emerald-200 bg-emerald-50',
                      item.severity === 'attention' && 'border-amber-200 bg-amber-50',
                      item.severity === 'action' && 'border-red-200 bg-red-50'
                    )}
                  >
                    <p className="text-sm font-semibold">{item.title}</p>
                    <p className="text-xs text-muted-foreground">{item.detail}</p>
                  </div>
                ))}
              </>
            )}
          </TabsContent>
          <TabsContent value="trends" className="space-y-4" data-tour="wellbeing-trends">
            <WellbeingTrendsPanel data={trends.data} isLoading={trends.isLoading} />
          </TabsContent>
          <TabsContent value="executive" data-tour="wellbeing-executive">
            {executive.isLoading ? (
              <Skeleton className="h-40 w-full" data-tour="wellbeing-radial" />
            ) : (
              <div className="space-y-4">
                <ToneLegend />
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" data-tour="wellbeing-radial">
                  {(executive.data?.indices ?? []).map((index) => {
                    const key = indexLabelKey(index.label);
                    const label = key.startsWith('chrome.') ? t(key) : index.label;
                    return (
                      <WellbeingRadialIndex
                        key={index.label}
                        label={label}
                        value={index.value}
                        unit={index.unit}
                        toneLabel={index.label}
                      />
                    );
                  })}
                </div>
              </div>
            )}
          </TabsContent>
          <TabsContent value="correlations" className="space-y-3" data-tour="wellbeing-correlations">
            <p className="text-xs text-muted-foreground">
              {t('chrome.wellbeing.correlationsHint')}
            </p>
            {correlations.isLoading ? (
              <Skeleton className="h-40 w-full" />
            ) : (
              <Table className="table-fixed">
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[38%] px-3 text-left">{t('tables.finding')}</TableHead>
                    <TableHead className="w-[12%] px-3 text-center">{t('tables.delta')}</TableHead>
                    <TableHead className="w-[10%] px-3 text-center">{t('tables.n')}</TableHead>
                    <TableHead className="w-[15%] px-3 text-center">{t('tables.confidence')}</TableHead>
                    <TableHead className="w-[25%] px-3 text-left">{t('tables.source')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(correlations.data?.findings ?? []).map((row) => (
                    <TableRow key={row.id}>
                      <TableCell className="whitespace-normal px-3 text-left">{row.finding}</TableCell>
                      <TableCell className="px-3 text-center tabular-nums">
                        {row.deltaPct != null ? `${row.deltaPct}%` : '—'}
                      </TableCell>
                      <TableCell className="px-3 text-center tabular-nums">{row.n}</TableCell>
                      <TableCell className="px-3 text-center">{row.confidence}</TableCell>
                      <TableCell className="whitespace-normal px-3 text-left">{row.sourceLabel}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </TabsContent>
          <TabsContent value="admin" className="space-y-3" data-tour="wellbeing-admin">
            <p className="text-xs text-muted-foreground">
              {t('chrome.wellbeing.adminHint')}
            </p>
            {daily.isLoading ? (
              <Skeleton className="h-40 w-full" />
            ) : adminPeople.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t('chrome.wellbeing.noAdminPeople')}</p>
            ) : (
              <WellbeingNamedCountrySections
                title={t('chrome.wellbeing.contactFeedback')}
                rows={adminPeople}
                highlightOwnerUid={focusOwnerUid}
                cardIdFor={(person) => `wellbeing-admin-person-${person.ownerUid}`}
                renderFooter={(person) => (
                  <WellbeingContactFeedbackForm person={person} date={daily.data?.date ?? ''} />
                )}
              />
            )}
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
