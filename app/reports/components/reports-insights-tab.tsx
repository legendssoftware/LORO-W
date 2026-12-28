'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Briefcase,
  ListChecks,
  MessagesSquare,
  PhoneCall,
  PhoneMissed,
  ShieldCheck,
} from 'lucide-react';
import { StatCard, type StatCardProps } from '@/components/dashboard-kit';
import { getActivityIntelligence } from '@/api/endpoints/reports-activity-intelligence';
import {
  useApiClient,
  useBranches,
  useSessionSync,
  useTokenReady,
  useUser,
} from '@/api/hooks';
import type { ActivityIntelligenceCluster } from '@/api/types/reports-activity-intelligence';
import { CallScoreRadialChart } from '@/app/calls/components/call-score-radial-chart';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { getReportsDataScope } from '@/lib/access';
import { cn } from '@/lib/utils';
import {
  fetchReportsOrgUsers,
  REPORTS_USERS_QUERY_KEY,
  resolveReportsAllowlistUids,
  userUidInAllowlist,
} from '../lib/reports-scope-allowlist';
import { useReportsDateRange } from '../lib/use-reports-date-range';
import { REPORTS_CHART_AMBER } from '../lib/reports-dashboard-chart-helpers';
import { ReportsDashboardToolbar } from './reports-dashboard-toolbar';
import { ReportsNamedBarChart } from './reports-named-bar-chart';
import { ReportsChartCard } from './reports-chart-card';
import { ReportsSection } from './reports-section';
import { ReportsMorningBrief } from './reports-morning-brief';
import { useTranslation } from 'react-i18next';

function SummaryStat({ sub, ...props }: Omit<StatCardProps, 'hint'> & { sub?: string }) {
  return <StatCard {...props} hint={sub} />;
}

function formatClock(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toISOString().slice(11, 16);
}

function pbxLabel(rate: number | null, telephone: number): string {
  if (telephone <= 0) return 'No telephone logs';
  if (rate == null) return 'Not measured';
  return `${Math.round(rate * 100)}% linked to PBX`;
}

function verdictClass(verdict: 'unusable' | 'mixed' | 'usable'): string {
  switch (verdict) {
    case 'unusable':
      return 'border-red-200 bg-red-50 text-red-950';
    case 'mixed':
      return 'border-amber-200 bg-amber-50 text-amber-950';
    case 'usable':
      return 'border-emerald-200 bg-emerald-50 text-emerald-950';
    default: {
      const _exhaustive: never = verdict;
      return _exhaustive;
    }
  }
}

function ClusterRow({
  cluster,
  from,
  to,
  showUserLink,
}: {
  cluster: ActivityIntelligenceCluster;
  from: string;
  to: string;
  showUserLink: boolean;
}) {
  const params = new URLSearchParams({ from, to });
  if (showUserLink && cluster.ownerClerkUserId) {
    params.set('userUid', cluster.ownerClerkUserId);
  }
  params.set('q', cluster.place);

  return (
    <TableRow>
      <TableCell className="max-w-[220px]">
        <Link
          href={`/visits?${params.toString()}`}
          className="font-medium text-foreground underline-offset-2 hover:underline"
        >
          {cluster.place}
        </Link>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {cluster.ownerName ?? 'Unknown owner'}
        </p>
      </TableCell>
      <TableCell className="tabular-nums">{cluster.count}</TableCell>
      <TableCell className="whitespace-nowrap text-xs">
        {formatClock(cluster.windowStart)}–{formatClock(cluster.windowEnd)}
        <span className="block text-muted-foreground">{cluster.windowMinutes} min</span>
      </TableCell>
      <TableCell className="tabular-nums">~{cluster.avgSeconds}s</TableCell>
      <TableCell>
        <div className="flex flex-wrap gap-1">
          {cluster.flags.map((flag) => (
            <Badge key={flag} variant="outline" className="text-[10px] font-normal">
              {flag.replace(/_/g, ' ')}
            </Badge>
          ))}
        </div>
      </TableCell>
    </TableRow>
  );
}

export function ReportsInsightsTab() {
  const { t } = useTranslation('screens');
  const { isTokenReady } = useTokenReady();
  const { backendUserData } = useSessionSync();
  const client = useApiClient();
  const accessLevel = backendUserData?.accessLevel;
  const scope = getReportsDataScope(accessLevel, backendUserData);
  const isMultiUser = scope !== 'self';
  const selfRef =
    backendUserData?.clerkUserId?.trim() ||
    (backendUserData?.uid != null ? String(backendUserData.uid) : null);

  const { startDate, endDate, from, to, setRange } = useReportsDateRange();
  const [branchFilter, setBranchFilter] = useState('all');
  const [userFilter, setUserFilter] = useState('all');

  const branchIdFilter =
    isMultiUser &&
    branchFilter !== 'all' &&
    Number.isFinite(Number(branchFilter))
      ? Number(branchFilter)
      : null;
  const userIdFilter = useMemo(() => {
    if (!isMultiUser) {
      return backendUserData?.uid != null && Number.isFinite(backendUserData.uid)
        ? Number(backendUserData.uid)
        : null;
    }
    if (userFilter !== 'all' && Number.isFinite(Number(userFilter))) {
      return Number(userFilter);
    }
    return null;
  }, [isMultiUser, backendUserData?.uid, userFilter]);

  const selfProfileQuery = useUser(selfRef, {
    enabled: isTokenReady && scope === 'team' && !!selfRef,
    includeAssignedClients: false,
  });

  const allowlistUids = useMemo(
    () =>
      resolveReportsAllowlistUids({
        scope,
        selfUid: backendUserData?.uid,
        managedStaff: selfProfileQuery.data?.managedStaff,
        managedBranches: backendUserData?.managedBranches,
      }),
    [scope, backendUserData?.uid, backendUserData?.managedBranches, selfProfileQuery.data?.managedStaff]
  );

  const branchesQuery = useBranches({ enabled: isTokenReady && isMultiUser });
  const usersQuery = useQuery({
    queryKey: [...REPORTS_USERS_QUERY_KEY, scope] as const,
    queryFn: () => fetchReportsOrgUsers(client),
    enabled: isTokenReady && isMultiUser,
    staleTime: 5 * 60 * 1000,
  });

  const allowlistedUsers = useMemo(
    () =>
      (usersQuery.data ?? []).filter((user) => userUidInAllowlist(user.uid, allowlistUids)),
    [usersQuery.data, allowlistUids]
  );

  const reportParams = useMemo(
    () => ({
      from,
      to,
      ...(branchIdFilter != null ? { branchId: branchIdFilter } : {}),
      ...(userIdFilter != null ? { userUid: userIdFilter } : {}),
    }),
    [from, to, branchIdFilter, userIdFilter]
  );

  const { data, isLoading, isError } = useQuery({
    queryKey: ['reports', 'activity-intelligence', reportParams],
    queryFn: () => getActivityIntelligence(client, reportParams),
    enabled: isTokenReady,
    staleTime: 60 * 1000,
    refetchOnMount: 'always',
  });

  const completenessBars = useMemo(
    () =>
      data
        ? [
            { name: t('chrome.reports.ins.blankNotes'), value: data.completeness.blankNotesPct },
            { name: t('chrome.reports.ins.noContact'), value: data.completeness.missingContactPct },
            { name: t('chrome.reports.ins.noFollowUp'), value: data.completeness.missingFollowUpPct },
            { name: t('chrome.reports.ins.zeroGps'), value: data.completeness.zeroGpsPct },
          ]
        : [],
    [data, t]
  );

  const opportunityFunnel = useMemo(
    () =>
      data
        ? [
            { label: t('chrome.reports.ins.connectedCalls'), value: data.funnel.connectedTelephone },
            { label: t('chrome.reports.cq.funnel.qualityConversations'), value: data.funnel.qualityConversations },
            { label: t('chrome.reports.ins.commercialFacts'), value: data.funnel.commercialFact },
            { label: t('chrome.reports.ins.nextSteps'), value: data.funnel.nextStep },
            { label: t('chrome.reports.ins.quotes'), value: data.funnel.withQuote },
            { label: t('chrome.reports.cq.missedPursuits'), value: data.funnel.missedOpportunities },
          ]
        : [],
    [data, t]
  );

  if (!isTokenReady || isLoading) {
    return (
      <div className="space-y-4" data-tour="reports-insights-tab">
        <Skeleton className="h-9 w-full max-w-xl" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <p className="text-sm text-destructive">{t('chrome.reports.ins.loadError')}</p>
    );
  }

  const empty = data.totals.activities === 0;

  return (
    <div className="space-y-5 pb-8" data-tour="reports-insights-tab">
      <ReportsMorningBrief />
      <ReportsDashboardToolbar
        startDate={startDate}
        endDate={endDate}
        onRangeChange={setRange}
        showDimensionFilters={isMultiUser}
        branches={branchesQuery.data}
        users={allowlistedUsers}
        selectedBranchId={branchFilter}
        onBranchChange={setBranchFilter}
        selectedUserId={userFilter}
        onUserChange={setUserFilter}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <SummaryStat
          icon={ShieldCheck}
          tone="primary"
          label={t('chrome.reports.ins.reliability')}
          value={`${data.reliability.score}/100`}
          sub={data.reliability.verdict}
        />
        <SummaryStat
          icon={PhoneCall}
          tone="chart5"
          label={t('chrome.reports.ins.connectedCalls')}
          value={String(data.funnel.connectedTelephone)}
          sub={`${data.funnel.deadAir} voicemail / no-answer`}
        />
        <SummaryStat
          icon={Briefcase}
          tone="chart4"
          label={t('chrome.reports.ins.commercialFacts')}
          value={String(data.funnel.commercialFact)}
          sub={`${data.funnel.commercialFactPct}% of connected work`}
        />
        <SummaryStat
          icon={ListChecks}
          tone="chart7"
          label={t('chrome.reports.ins.nextSteps')}
          value={String(data.funnel.nextStep)}
          sub={`${data.funnel.nextStepPct}% of connected work`}
        />
        <SummaryStat
          icon={MessagesSquare}
          tone="chart6"
          label={t('chrome.reports.cq.funnel.qualityConversations')}
          value={String(data.funnel.qualityConversations)}
          sub={pbxLabel(data.pbxMatchRate, data.telephoneCount)}
        />
        <SummaryStat
          icon={PhoneMissed}
          tone="destructive"
          label={t('chrome.reports.ins.missedPursuitsPbx')}
          value={String(data.funnel.missedOpportunities)}
          sub={
            data.pbxMatchedCount > 0
              ? `${data.funnel.missedOpportunities} of ${data.pbxMatchedCount} PBX-linked calls`
              : 'No PBX-linked calls'
          }
        />
      </div>

      <p className="text-xs text-muted-foreground">{data.reliability.disclaimer}</p>

      {empty ? (
        <p className="py-12 text-center text-sm text-muted-foreground">
          {t('chrome.reports.ins.noCrm')}
        </p>
      ) : (
        <>
          <div className="grid gap-4 lg:grid-cols-2">
            <ReportsChartCard
              title={t('chrome.reports.ins.reliabilityScore')}
              description={t('chrome.reports.ins.reliabilityHint')}
            >
              <div className="flex flex-col items-center gap-3 py-2">
                <CallScoreRadialChart score={data.reliability.score} />
                <Badge
                  variant="outline"
                  className={cn('capitalize', verdictClass(data.reliability.verdict))}
                >
                  {data.reliability.verdict}
                </Badge>
              </div>
            </ReportsChartCard>
            <ReportsChartCard
              title={t('chrome.reports.ins.completenessGaps')}
              description="Blank notes and GPS are all CRM logs. Contact and follow-up are connected work only. Voicemail is not a missing quote."
            >
              <ReportsNamedBarChart
                data={completenessBars}
                fill={REPORTS_CHART_AMBER}
                yAxisLabel="Percent missing"
                heightClassName="h-[240px]"
              />
            </ReportsChartCard>
          </div>

          {data.brief ? (
            <ReportsSection
              title={t('chrome.reports.ins.summary')}
              description={t('chrome.reports.ins.summaryHint')}
            >
              <div className="rounded-lg border border-border/60 bg-card p-4 text-sm leading-relaxed text-foreground">
                {data.brief.summary}
              </div>
              {data.brief.trends.length > 0 ? (
                <ul className="grid gap-2 sm:grid-cols-2">
                  {data.brief.trends.map((trend) => (
                    <li
                      key={trend.label}
                      className="rounded-lg border border-border/60 bg-muted/20 p-3"
                    >
                      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                        {trend.label}
                        <span className="ml-2 normal-case text-foreground">
                          {trend.direction}
                        </span>
                      </p>
                      <p className="mt-1 text-sm">{trend.detail}</p>
                    </li>
                  ))}
                </ul>
              ) : null}
            </ReportsSection>
          ) : null}

          <ReportsSection
            title={t('chrome.reports.cq.funnelTitle')}
            description="CRM connected work except quality conversations and missed pursuits, which come from PBX recordings linked to those check-ins."
          >
            <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-6">
              {opportunityFunnel.map((step) => (
                <div
                  key={step.label}
                  className="rounded-lg border border-border/60 bg-muted/20 p-3"
                >
                  <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                    {step.label}
                  </p>
                  <p className="mt-1 text-sm font-semibold tabular-nums text-foreground">
                    {step.value}
                  </p>
                </div>
              ))}
            </div>
          </ReportsSection>

          <ReportsSection
            title={t('chrome.reports.ins.burstClusters')}
            description="Packed telephone logs at one place — the Maputo / Klipspruit pattern."
          >
            {data.clusters.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                {t('chrome.reports.ins.noBursts')}
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('tables.place')}</TableHead>
                    <TableHead>{t('tables.calls')}</TableHead>
                    <TableHead>{t('tables.window')}</TableHead>
                    <TableHead>{t('tables.avg')}</TableHead>
                    <TableHead>{t('tables.flags')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.clusters.map((cluster) => (
                    <ClusterRow
                      key={`${cluster.ownerClerkUserId ?? 'unknown'}-${cluster.place}-${cluster.windowStart}`}
                      cluster={cluster}
                      from={from}
                      to={to}
                      showUserLink={isMultiUser}
                    />
                  ))}
                </TableBody>
              </Table>
            )}
          </ReportsSection>

          <div className="grid gap-4 lg:grid-cols-2">
            <ReportsSection title={t('chrome.reports.ins.whatItDoesNotProve')}>
              <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
                {(data.brief?.dataGaps ?? []).map((gap) => (
                  <li key={gap}>{gap}</li>
                ))}
              </ul>
            </ReportsSection>
            <ReportsSection title={t('chrome.reports.ins.recommendedActions')}>
              <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
                {(data.brief?.recommendedActions ?? []).map((action) => (
                  <li key={action}>{action}</li>
                ))}
              </ul>
            </ReportsSection>
          </div>
        </>
      )}
    </div>
  );
}
