'use client';

import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  useSessionSync,
  useTokenReady,
  useUser,
  useUserTarget,
  useApiClient,
  useEngagementRange,
  useTravelRange,
  useAttendanceReport,
  usePayrollHoursAll,
  useAttMetricsByUser,
  useProfileSales,
  useDailyProductivity,
  useBranches,
  useExchangeRates,
  useAdjustedTargets,
  usePolicyReport,
  useFuelBalances,
} from '@/api/hooks';
import { getBranchDisplayLabel } from '@/api/types/branch';
import type { AdjustedTargetRow, PolicyReportParams, PolicyReportRow } from '@/api/types/performance-policy';
import {
  readStoredReportsPageSize,
  REPORTS_PAGE_SIZE_STORAGE_KEY,
  type ReportsPageSize,
} from '@/app/reports/components/reports-list-pagination';
import { ReportsTargetDetailDialog } from '@/app/reports/components/reports-target-detail-dialog';
import { TargetsKpis } from '@/app/reports/components/targets-kpis';
import { TargetsCharts } from '@/app/reports/components/targets-charts';
import { TargetsTableSection } from '@/app/reports/components/targets-table-section';
import {
  ReportsTargetsToolbar,
  type ReportsTargetsSortMetric,
} from '@/app/reports/components/reports-targets-toolbar';
import {
  REPORTS_USERS_QUERY_KEY,
  resolveReportsAllowlistUids,
  userUidInAllowlist,
  fetchReportsOrgUsers,
} from '@/app/reports/lib/reports-scope-allowlist';
import { filterUsersByBranch, filterUsersByBranchUids } from '@/app/reports/lib/reports-user-branch';
import {
  branchUidsMatchingGeo,
  filterBranchesByGeo,
  getSortedUniqueCountriesFromBranches,
  getSortedUniqueProvincesFromBranches,
  hasActiveGeoFilters,
} from '@/app/reports/lib/reports-branch-geo';
import { resolveAttendanceReportPeriodHours } from '@/api/types/attendance';
import type { FuelAllowanceBalance } from '@/api/endpoints/fuel-allowance';
import type { UserListItem, UserTargetListFields } from '@/api/endpoints/user';
import {
  applyErpSalesToRow,
  applyFuelForecastToRow,
  applyImportBookToRow,
  applyProductivityToRow,
  averageProductivityScore,
  overlayTargetRowFilters,
  policyCellForRef,
  resolveTargetPeriodEngagementParams,
  rowFromPersonalTarget,
  targetRowFromUserListItem,
  branchCountryMapFromList,
  type ReportsTargetRow,
} from '@/app/reports/lib/reports-target-row';
import {
  applyCurrencyViewToRow,
  buildExchangeRateMap,
  currencyViewNeedsRates,
  type ReportsTargetsCurrencyView,
} from '@/app/reports/lib/reports-target-currency';
import {
  getPageRowEnrichmentKey,
  usePhasedPageEnrichment,
} from '@/app/reports/lib/use-phased-page-enrichment';
import {
  isPolicyRangeTooLong,
  isPolicyWindowClosed,
  toPolicyWindow,
} from '@/app/reports/lib/reports-policy-window';
import { exportReportsTargets } from '@/app/reports/lib/reports-targets-export';
import { useLeadIngestion } from '@/app/reports/lib/use-lead-ingestion';
import { downloadTravelExport } from '@/api/endpoints/reports-travel-export';
import { QueryErrorBanner } from '@/components/query-error-banner';
import { MapPinned } from 'lucide-react';
import { countryOrPlaceNode, knownCountryFlag, labelWithoutLeadingFlag } from '@/lib/filter-glyphs';
import { getReportsDataScope } from '@/lib/access';
import { getQueryErrorMessage } from '@/lib/api/query-error';
import {
  formatUtcYmd,
  resolveTargetsUtcCalendarRange,
  orgToday,
} from '@/lib/utils/overview-daily-summary';
import { userListItemInLeadsVisitsReportingCohort } from '@/lib/utils/user-has-performance-target';

const SEARCH_DEBOUNCE_MS = 300;

/** Metrics that need per-page enrich before a page-local re-sort is meaningful. */
const PAGE_LOCAL_SORT_METRICS = new Set<ReportsTargetsSortMetric>([
  'sales',
  'quotations',
  'achievement',
  'productivity',
]);

function userDisplayName(user: UserListItem): string {
  return [user.name, user.surname].filter(Boolean).join(' ').trim() || user.email;
}

function compareUsersByName(a: UserListItem, b: UserListItem): number {
  return userDisplayName(a).localeCompare(userDisplayName(b));
}

function periodDatesFromUserTarget(
  userTarget: UserTargetListFields | Record<string, unknown> | null | undefined
): { periodStartDate?: string | null; periodEndDate?: string | null } {
  if (!userTarget || typeof userTarget !== 'object') return {};
  const ut = userTarget as UserTargetListFields & {
    personalTargets?: { periodStartDate?: string | null; periodEndDate?: string | null };
  };
  const personal = ut.personalTargets;
  if (personal && typeof personal === 'object') {
    return {
      periodStartDate: personal.periodStartDate ?? ut.periodStartDate ?? null,
      periodEndDate: personal.periodEndDate ?? ut.periodEndDate ?? null,
    };
  }
  return {
    periodStartDate: ut.periodStartDate ?? null,
    periodEndDate: ut.periodEndDate ?? null,
  };
}

function sortTargetRows(
  rows: ReportsTargetRow[],
  metric: ReportsTargetsSortMetric
): ReportsTargetRow[] {
  return [...rows].sort((a, b) => {
    switch (metric) {
      case 'achievement':
        return b.achievement - a.achievement || a.name.localeCompare(b.name);
      case 'sales':
        return (
          b.sales.progress - a.sales.progress ||
          b.sales.current - a.sales.current ||
          a.name.localeCompare(b.name)
        );
      case 'quotations':
        return (
          b.quotations.progress - a.quotations.progress ||
          b.quotations.current - a.quotations.current ||
          a.name.localeCompare(b.name)
        );
      case 'calls':
        return (
          b.calls.progress - a.calls.progress ||
          b.calls.current - a.calls.current ||
          a.name.localeCompare(b.name)
        );
      case 'visits':
        return (
          b.visits.progress - a.visits.progress ||
          b.visits.current - a.visits.current ||
          a.name.localeCompare(b.name)
        );
      case 'leads':
        return (
          b.leads.progress - a.leads.progress ||
          b.leads.current - a.leads.current ||
          a.name.localeCompare(b.name)
        );
      case 'hours':
        return (
          b.hours.progress - a.hours.progress ||
          b.hours.current - a.hours.current ||
          a.name.localeCompare(b.name)
        );
      case 'travel':
        return (
          (b.travel?.distanceKm ?? 0) - (a.travel?.distanceKm ?? 0) ||
          (b.travel?.petrolClaimAmount ?? 0) - (a.travel?.petrolClaimAmount ?? 0) ||
          a.name.localeCompare(b.name)
        );
      case 'productivity': {
        const sa = a.productivity.score ?? -1;
        const sb = b.productivity.score ?? -1;
        return sb - sa || a.name.localeCompare(b.name);
      }
      case 'policy': {
        // Lowest policy activity first surfaces who needs attention; rows without a policy sort last.
        const pa = a.policy?.activityPct ?? Number.POSITIVE_INFINITY;
        const pb = b.policy?.activityPct ?? Number.POSITIVE_INFINITY;
        return pa - pb || a.name.localeCompare(b.name);
      }
      case 'name':
        return a.name.localeCompare(b.name);
      default: {
        const _exhaustive: never = metric;
        return _exhaustive;
      }
    }
  });
}

export function ReportsOverviewTab() {
  const { isTokenReady } = useTokenReady();
  const { backendUserData, isSyncing } = useSessionSync();
  const client = useApiClient();

  const accessLevel = backendUserData?.accessLevel;
  const scope = getReportsDataScope(accessLevel, backendUserData);
  const isMultiUser = scope !== 'self';
  const selfRef =
    backendUserData?.clerkUserId?.trim() ||
    (backendUserData?.uid != null ? String(backendUserData.uid) : null);

  const today = orgToday();
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<ReportsPageSize>(25);
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(today);
  const [useAllTime, setUseAllTime] = useState(false);
  const [travelExportLoading, setTravelExportLoading] = useState(false);
  const [selectedRow, setSelectedRow] = useState<ReportsTargetRow | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [branchFilter, setBranchFilter] = useState('all');
  const [userFilter, setUserFilter] = useState('all');
  const [countryFilter, setCountryFilter] = useState('all');
  const [provinceFilter, setProvinceFilter] = useState('all');
  const [sortMetric, setSortMetric] =
    useState<ReportsTargetsSortMetric>('name');
  const [currencyView, setCurrencyView] =
    useState<ReportsTargetsCurrencyView>('set');

  useEffect(() => {
    setPageSize(readStoredReportsPageSize());
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim().toLowerCase());
    }, SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(id);
  }, [searchInput]);

  useEffect(() => {
    setPage(1);
  }, [
    debouncedSearch,
    scope,
    useAllTime,
    startDate,
    endDate,
    pageSize,
    branchFilter,
    userFilter,
    countryFilter,
    provinceFilter,
    sortMetric,
    currencyView,
  ]);

  const branchesQuery = useBranches({
    enabled: isTokenReady && !isSyncing,
  });

  const allBranches = branchesQuery.data ?? [];

  const countryOptions = useMemo(
    () =>
      getSortedUniqueCountriesFromBranches(allBranches).map((country) => ({
        value: country,
        label: labelWithoutLeadingFlag(country, knownCountryFlag(country)),
        icon: countryOrPlaceNode(country),
        searchExtra: country,
      })),
    [allBranches]
  );

  const provinceOptions = useMemo(
    () =>
      getSortedUniqueProvincesFromBranches(allBranches, countryFilter).map(
        (province) => ({
          value: province,
          label: province,
          icon: <MapPinned className="size-4 shrink-0 text-muted-foreground" aria-hidden />,
          searchExtra: province,
        })
      ),
    [allBranches, countryFilter]
  );

  const geoFilters = useMemo(
    () => ({
      country: countryFilter,
      province: provinceFilter,
    }),
    [countryFilter, provinceFilter]
  );

  const geoScopedBranches = useMemo(
    () => filterBranchesByGeo(allBranches, geoFilters),
    [allBranches, geoFilters]
  );

  const geoScopedBranchUids = useMemo(
    () => branchUidsMatchingGeo(allBranches, geoFilters),
    [allBranches, geoFilters]
  );

  const geoFiltersActive = hasActiveGeoFilters(geoFilters);

  const branchCountryByUid = useMemo(
    () => branchCountryMapFromList(branchesQuery.data ?? []),
    [branchesQuery.data]
  );

  const selfProfileQuery = useUser(selfRef, {
    enabled: isTokenReady && !isSyncing && scope === 'team' && !!selfRef,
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

  const branchIdFilter =
    isMultiUser &&
    branchFilter !== 'all' &&
    Number.isFinite(Number(branchFilter))
      ? Number(branchFilter)
      : null;

  const rangeParams = useMemo(() => {
    if (useAllTime) return null;
    const resolved = resolveTargetsUtcCalendarRange(startDate, endDate);
    return {
      from: resolved.fromYmd,
      to: resolved.toYmd,
      ...(branchIdFilter != null ? { branchId: branchIdFilter } : {}),
    };
  }, [useAllTime, startDate, endDate, branchIdFilter]);

  const forexDate = useMemo(() => {
    if (rangeParams?.to) return rangeParams.to;
    return formatUtcYmd(today);
  }, [rangeParams?.to, today]);

  useEffect(() => {
    if (process.env.NODE_ENV !== 'development') return;
    console.debug('[reports-targets] filters', {
      useAllTime,
      startDate: formatUtcYmd(startDate),
      endDate: formatUtcYmd(endDate),
      rangeParams,
      debouncedSearch,
      scope,
      allowlistUids,
    });
  }, [
    useAllTime,
    startDate,
    endDate,
    rangeParams,
    debouncedSearch,
    scope,
    allowlistUids,
  ]);

  const usersQuery = useQuery({
    queryKey: [...REPORTS_USERS_QUERY_KEY, scope] as const,
    queryFn: () => fetchReportsOrgUsers(client),
    enabled: isTokenReady && !isSyncing && isMultiUser,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });

  const selfTargetQuery = useUserTarget(selfRef, {
    enabled: isTokenReady && !isSyncing && !isMultiUser && !!selfRef,
  });

  const usersForPeriodDates = useMemo(
    () =>
      (usersQuery.data ?? []).filter((u) =>
        userUidInAllowlist(u.uid, allowlistUids)
      ),
    [usersQuery.data, allowlistUids]
  );

  const targetPeriodRangeParams = useMemo(() => {
    if (!useAllTime) return null;
    const branchOpt =
      branchIdFilter != null ? { branchId: branchIdFilter } : undefined;
    if (!isMultiUser) {
      const dates = periodDatesFromUserTarget(selfTargetQuery.data?.userTarget);
      return resolveTargetPeriodEngagementParams([dates], {
        ...branchOpt,
        today,
      });
    }
    const sources = usersForPeriodDates
      .filter(userListItemInLeadsVisitsReportingCohort)
      .map((user) => periodDatesFromUserTarget(user.userTarget));
    return resolveTargetPeriodEngagementParams(sources, {
      ...branchOpt,
      today,
    });
  }, [
    useAllTime,
    isMultiUser,
    selfTargetQuery.data?.userTarget,
    usersForPeriodDates,
    branchIdFilter,
    today,
  ]);

  const engagementQueryParams = rangeParams ?? targetPeriodRangeParams;

  const engagementMode = 'full' as const;

  const engagementQuery = useEngagementRange(engagementQueryParams, {
    enabled: isTokenReady && !isSyncing && !!engagementQueryParams,
  });

  const travelQuery = useTravelRange(engagementQueryParams, {
    enabled: isTokenReady && !isSyncing && !!engagementQueryParams,
  });

  /**
   * One policy report call for the whole range (not per row). Its `expectedDays` is the single source for
   * target proration so this table and the Policy tab agree. Skipped for all-time and over-long ranges.
   */
  const policyParams = useMemo((): PolicyReportParams | null => {
    if (!rangeParams || isPolicyRangeTooLong(rangeParams.from, rangeParams.to)) return null;
    return {
      ...toPolicyWindow(rangeParams.from, rangeParams.to),
      ...(rangeParams.branchId != null ? { branchUid: rangeParams.branchId } : {}),
      limit: 500,
    };
  }, [rangeParams]);

  const policyQuery = usePolicyReport(policyParams, {
    enabled: isTokenReady && !isSyncing && !!policyParams,
    windowIsClosed: policyParams ? isPolicyWindowClosed(rangeParams?.to ?? '') : false,
  });

  const adjustedTargetsQuery = useAdjustedTargets(policyParams, {
    enabled: isTokenReady && !isSyncing && !!policyParams,
    windowIsClosed: policyParams ? isPolicyWindowClosed(rangeParams?.to ?? '') : false,
  });

  /** A 404/403 (policy off or no access) leaves the map empty so the columns show a dash. */
  const policyByRef = useMemo(() => {
    const map = new Map<string, PolicyReportRow>();
    for (const row of policyQuery.data?.rows ?? []) map.set(row.user.clerkUserId, row);
    return map;
  }, [policyQuery.data?.rows]);

  /** Server-computed absence-adjusted targets (works even when the performance policy is off). */
  const adjustedTargetsByRef = useMemo(() => {
    const map = new Map<string, AdjustedTargetRow>();
    for (const row of adjustedTargetsQuery.data?.rows ?? []) map.set(row.user.clerkUserId, row);
    return map;
  }, [adjustedTargetsQuery.data?.rows]);
  const policyPending = !!policyParams && policyQuery.isLoading;

  const attendanceReportQuery = useAttendanceReport(
    {
      dateFrom: rangeParams?.from,
      dateTo: rangeParams?.to,
      includeUserDetails: false,
      ...(branchIdFilter != null ? { branchId: String(branchIdFilter) } : {}),
    },
    {
      enabled: isTokenReady && !isSyncing && !!rangeParams,
    }
  );

  const payrollHoursQuery = usePayrollHoursAll(
    {
      ...(branchIdFilter != null ? { branchId: String(branchIdFilter) } : {}),
    },
    {
      enabled: isTokenReady && !isSyncing && useAllTime && isMultiUser,
    }
  );

  const selfAttMetricsQuery = useAttMetricsByUser(
    !isMultiUser ? backendUserData?.uid ?? null : null,
    {
      enabled:
        isTokenReady &&
        !isSyncing &&
        !isMultiUser &&
        useAllTime &&
        backendUserData?.uid != null,
    }
  );

  const engagementByUid = useMemo(() => {
    const map = new Map<
      number,
      {
        callCount: number;
        countableCallCount?: number;
        telephoneCount?: number;
        whatsappCount?: number;
        emailCount?: number;
        landlineCount?: number;
        otherCount?: number;
        allActivityCount?: number;
        leadCount: number;
        visitCount: number;
        quotationCount: number;
        quotationAmount: number;
      }
    >();
    for (const u of engagementQuery.data?.users ?? []) {
      map.set(u.uid, {
        callCount: u.callCount,
        countableCallCount: u.countableCallCount,
        telephoneCount: u.telephoneCount,
        whatsappCount: u.whatsappCount,
        emailCount: u.emailCount,
        landlineCount: u.landlineCount,
        otherCount: u.otherCount,
        allActivityCount: u.allActivityCount,
        leadCount: u.leadCount,
        visitCount: u.visitCount,
        quotationCount: u.quotationCount ?? 0,
        quotationAmount: u.quotationAmount ?? 0,
      });
    }
    return map;
  }, [engagementQuery.data?.users]);

  const hoursByUid = useMemo(() => {
    const map = new Map<number, number>();
    if (rangeParams && attendanceReportQuery.isSuccess) {
      for (const m of attendanceReportQuery.data?.report?.userMetrics ?? []) {
        map.set(m.userId, resolveAttendanceReportPeriodHours(m.metrics));
      }
      return map;
    }
    if (useAllTime && isMultiUser && payrollHoursQuery.isSuccess) {
      for (const m of payrollHoursQuery.data?.userMetrics ?? []) {
        map.set(m.userId, m.payrollHours);
      }
      return map;
    }
    if (
      useAllTime &&
      !isMultiUser &&
      selfAttMetricsQuery.isSuccess &&
      backendUserData?.uid != null
    ) {
      const payroll = selfAttMetricsQuery.data?.totalHours?.payrollHours;
      if (typeof payroll === 'number' && Number.isFinite(payroll)) {
        map.set(backendUserData.uid, payroll);
      }
    }
    return map;
  }, [
    rangeParams,
    attendanceReportQuery.isSuccess,
    attendanceReportQuery.data?.report?.userMetrics,
    useAllTime,
    isMultiUser,
    payrollHoursQuery.isSuccess,
    payrollHoursQuery.data?.userMetrics,
    selfAttMetricsQuery.isSuccess,
    selfAttMetricsQuery.data?.totalHours?.payrollHours,
    backendUserData?.uid,
  ]);

  const travelByUid = useMemo(() => {
    const map = new Map<
      number,
      {
        distanceKm: number;
        visitCount: number;
        petrolClaimCount: number;
        petrolClaimAmount: number;
        fuelAllowance: number;
        fuelSpentZar: number;
        fuelPriced: boolean;
      }
    >();
    for (const u of travelQuery.data?.users ?? []) {
      map.set(u.uid, {
        distanceKm: u.distanceKm ?? 0,
        visitCount: u.visitCount ?? 0,
        petrolClaimCount: u.petrolClaimCount ?? 0,
        petrolClaimAmount: u.petrolClaimAmount ?? 0,
        fuelAllowance: u.fuelAllowance ?? 0,
        fuelSpentZar: u.fuelSpentZar ?? 0,
        fuelPriced: u.fuelPriced === true,
      });
    }
    return map;
  }, [travelQuery.data?.users]);

  const travelReady = !!engagementQueryParams && travelQuery.isSuccess;
  const travelOverlayPending =
    !!engagementQueryParams && !travelReady && !travelQuery.isError;

  const hoursOverlayReady = rangeParams
    ? attendanceReportQuery.isSuccess
    : useAllTime
      ? isMultiUser
        ? payrollHoursQuery.isSuccess
        : selfAttMetricsQuery.isSuccess
      : false;

  const allowlistedUsers = useMemo(
    () =>
      (usersQuery.data ?? []).filter((u) =>
        userUidInAllowlist(u.uid, allowlistUids)
      ),
    [usersQuery.data, allowlistUids]
  );

  const branchScopedUsers = useMemo(() => {
    let users = allowlistedUsers;
    if (branchIdFilter != null) {
      users = filterUsersByBranch(users, branchIdFilter);
    } else if (geoFiltersActive) {
      users = filterUsersByBranchUids(users, geoScopedBranchUids);
    }
    return users;
  }, [
    allowlistedUsers,
    branchIdFilter,
    geoFiltersActive,
    geoScopedBranchUids,
  ]);

  const selectedBranch = useMemo(
    () =>
      branchIdFilter != null
        ? (branchesQuery.data ?? []).find((b) => b.uid === branchIdFilter) ??
          null
        : null,
    [branchesQuery.data, branchIdFilter]
  );

  /** When a branch is selected but the branches/users list has not resolved yet, avoid unfiltered rows. */
  const branchFilterPending =
    branchIdFilter != null &&
    ((branchesQuery.isLoading && selectedBranch == null) ||
      (!usersQuery.isSuccess && usersQuery.data == null)) ||
    (geoFiltersActive && branchesQuery.isLoading);

  const cohortUsersForToolbar = useMemo(
    () =>
      branchScopedUsers.filter(userListItemInLeadsVisitsReportingCohort),
    [branchScopedUsers]
  );

  const filteredCohortUsers = useMemo((): UserListItem[] => {
    if (!isMultiUser || branchFilterPending) return [];
    return branchScopedUsers
      .filter(userListItemInLeadsVisitsReportingCohort)
      .filter((user) => {
        if (userFilter !== 'all' && String(user.uid) !== userFilter) {
          return false;
        }
        if (!debouncedSearch) return true;
        const branchLabel = getBranchDisplayLabel(user.branch) || '';
        const hay = [
          user.name,
          user.surname,
          user.email,
          branchLabel,
          user.branch?.name,
          user.branch?.alias,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return hay.includes(debouncedSearch);
      });
  }, [
    isMultiUser,
    branchFilterPending,
    branchScopedUsers,
    debouncedSearch,
    userFilter,
  ]);

  const engagementReady = !!engagementQueryParams && engagementQuery.isSuccess;
  /** Date-filtered engagement columns stay in skeleton until range API succeeds. */
  const engagementOverlayPending =
    !!rangeParams && !engagementReady && !engagementQuery.isError;
  /** All-time: quotations column skeleton while target-period engagement loads. */
  const quotationEngagementPending =
    useAllTime &&
    !!engagementQueryParams &&
    !engagementReady &&
    !engagementQuery.isError;
  const quotationEngagementError =
    !!engagementQueryParams && engagementQuery.isError;
  const hoursOverlayPending =
    (!!rangeParams && !hoursOverlayReady && !attendanceReportQuery.isError) ||
    engagementOverlayPending;
  const quotationCountAvailable = engagementReady;

  const cohortRows = useMemo((): ReportsTargetRow[] => {
    if (!isMultiUser || branchFilterPending || engagementOverlayPending) return [];

    const rows = filteredCohortUsers.map((user) =>
      targetRowFromUserListItem(user, {
        branchCountryByUid,
        rangeParams,
        engagementByUid,
        engagementReady,
        engagementMode,
        engagementRangeParams: engagementQueryParams,
        hoursByUid,
        hoursOverlayReady,
        travelByUid,
        travelReady,
        policyByRef,
        policyPending,
        adjustedTargetsByRef,
      })
    );

    const metricForCohort = PAGE_LOCAL_SORT_METRICS.has(sortMetric)
      ? 'name'
      : sortMetric;
    return sortTargetRows(rows, metricForCohort);
  }, [
    isMultiUser,
    branchFilterPending,
    engagementOverlayPending,
    filteredCohortUsers,
    sortMetric,
    rangeParams,
    engagementByUid,
    engagementReady,
    engagementMode,
    engagementQueryParams,
    hoursOverlayReady,
    hoursByUid,
    travelByUid,
    travelReady,
    branchCountryByUid,
    policyByRef,
    policyPending,
    adjustedTargetsByRef,
  ]);

  const total = filteredCohortUsers.length;
  const totalPages = total === 0 ? 0 : Math.ceil(total / pageSize);
  const safePage = totalPages === 0 ? 1 : Math.min(page, totalPages);
  const pageRows = useMemo(() => {
    if (!isMultiUser || branchFilterPending) return [];
    const start = (safePage - 1) * pageSize;

    if (engagementOverlayPending) {
      const users = [...filteredCohortUsers].sort(compareUsersByName);
      return users.slice(start, start + pageSize).map((user) =>
        targetRowFromUserListItem(user, {
          branchCountryByUid,
          rangeParams,
          engagementReady: false,
          hoursOverlayReady: false,
          policyByRef,
          policyPending,
          adjustedTargetsByRef,
        })
      );
    }

    return cohortRows.slice(start, start + pageSize);
  }, [
    isMultiUser,
    branchFilterPending,
    engagementOverlayPending,
    filteredCohortUsers,
    cohortRows,
    safePage,
    pageSize,
    branchCountryByUid,
    rangeParams,
    policyByRef,
    policyPending,
    adjustedTargetsByRef,
  ]);

  const [excludedCustomerCategories, setExcludedCustomerCategories] = useState<string[]>([]);

  const {
    enrichmentByKey,
    customerCategories,
    isEnriching,
    enrichRow: applyPhasedEnrichment,
  } = usePhasedPageEnrichment({
    pageRows,
    client,
    enabled: isTokenReady && isMultiUser && pageRows.length > 0,
    rangeFrom: rangeParams?.from ?? null,
    rangeTo: rangeParams?.to ?? null,
    excludeCustomerCategories: excludedCustomerCategories,
    preserveRangeMetrics: engagementReady,
  });

  const enrichedPageRows = useMemo(() => {
    return pageRows.map((row) => {
      let next = applyPhasedEnrichment(row);
      const enrich = enrichmentByKey.get(getPageRowEnrichmentKey(row));
      if (enrich?.erpLoading) {
        next = { ...next, salesLoading: true };
      } else if (next.salesLoading) {
        next = { ...next, salesLoading: false };
      }
      return next;
    });
  }, [pageRows, applyPhasedEnrichment, enrichmentByKey]);

  const selfHasSalesTarget = useMemo(() => {
    const ut = selfTargetQuery.data?.userTarget;
    if (!ut || typeof ut !== 'object') return false;
    const personal =
      'personalTargets' in ut &&
      ut.personalTargets &&
      typeof ut.personalTargets === 'object'
        ? (ut.personalTargets as { sales?: { target?: unknown } })
        : null;
    const t = personal?.sales?.target;
    const n = typeof t === 'number' ? t : Number(t);
    return Number.isFinite(n) && n > 0;
  }, [selfTargetQuery.data?.userTarget]);

  const selfErpSalesQuery = useProfileSales({
    enabled:
      isTokenReady &&
      !isSyncing &&
      !isMultiUser &&
      !!selfRef &&
      selfHasSalesTarget,
  });

  const selfProductivityQuery = useDailyProductivity(
    selfRef,
    rangeParams?.from ?? null,
    rangeParams?.to ?? null,
    {
      enabled:
        isTokenReady &&
        !isSyncing &&
        !isMultiUser &&
        !!selfRef &&
        !!rangeParams?.from &&
        !!rangeParams?.to,
    }
  );

  const selfRow = useMemo((): ReportsTargetRow | null => {
    if (isMultiUser || !backendUserData || !selfRef) return null;
    const name =
      [backendUserData.name, backendUserData.surname].filter(Boolean).join(' ').trim() ||
      backendUserData.email ||
      'You';
    const branchLabel =
      getBranchDisplayLabel(
        backendUserData.branch as { name?: string; alias?: string | null } | null
      ) || null;
    const selfBranchUid =
      backendUserData.branch?.uid ?? backendUserData.branchUid ?? null;
    const branchCountryCode =
      selfBranchUid != null
        ? branchCountryByUid.get(Number(selfBranchUid)) ?? null
        : null;
    let row = rowFromPersonalTarget({
      userId: backendUserData.uid,
      ref: selfRef,
      name,
      email: backendUserData.email ?? '',
      photoURL: backendUserData.photoURL ?? backendUserData.avatar ?? null,
      branch: branchLabel,
      branchCountryCode,
      workforceType: backendUserData.workforceType ?? null,
      dashboard: selfTargetQuery.data?.userTarget ?? null,
    });
    if (row) {
      row = overlayTargetRowFilters(row, {
        rangeParams,
        engagement: engagementByUid.get(row.userId),
        engagementReady,
        engagementMode,
        engagementRangeParams: engagementQueryParams,
        hoursWorked: hoursByUid.get(row.userId),
        hoursOverlayReady,
        travel: travelByUid.get(row.userId),
        travelReady,
        policy: policyCellForRef(policyByRef, row.ref),
        policyPending,
        adjustedTargets: adjustedTargetsByRef.get(row.ref) ?? null,
      });
      const erpPending =
        selfHasSalesTarget &&
        selfErpSalesQuery.isLoading &&
        selfErpSalesQuery.data == null;
      row = {
        ...applyErpSalesToRow(row, selfErpSalesQuery.data?.totalRevenue),
        salesLoading: erpPending,
      };
      if (rangeParams) {
        row = applyProductivityToRow(
          row,
          averageProductivityScore(selfProductivityQuery.data?.days),
          { isLoading: selfProductivityQuery.isLoading }
        );
      }
    }
    return row;
  }, [
    isMultiUser,
    backendUserData,
    selfRef,
    selfTargetQuery.data?.userTarget,
    rangeParams,
    engagementByUid,
    engagementReady,
    engagementMode,
    engagementQueryParams,
    hoursOverlayReady,
    hoursByUid,
    travelByUid,
    travelReady,
    policyByRef,
    policyPending,
    adjustedTargetsByRef,
    selfHasSalesTarget,
    selfErpSalesQuery.isLoading,
    selfErpSalesQuery.data,
    selfProductivityQuery.data?.days,
    selfProductivityQuery.isLoading,
    branchCountryByUid,
  ]);

  const ingestionUserIds = useMemo(() => {
    const ids = new Set<number>();
    const source = isMultiUser ? pageRows : selfRow ? [selfRow] : [];
    for (const row of source) {
      if (row.userId > 0) ids.add(row.userId);
      for (const memberId of row.managedStaffUids ?? []) {
        if (memberId > 0) ids.add(memberId);
      }
    }
    return [...ids];
  }, [isMultiUser, pageRows, selfRow]);

  const ingestionQuery = useLeadIngestion({
    client,
    userIds: ingestionUserIds,
    enabled: isTokenReady && !isSyncing && ingestionUserIds.length > 0,
  });

  const fuelBalancesQuery = useFuelBalances({
    enabled: isTokenReady && !isSyncing,
  });
  const fuelByUserId = useMemo(() => {
    const map = new Map<number, FuelAllowanceBalance>();
    for (const user of fuelBalancesQuery.data?.users ?? []) map.set(user.userId, user);
    return map;
  }, [fuelBalancesQuery.data?.users]);

  const displayRows = useMemo(() => {
    const source = isMultiUser ? enrichedPageRows : selfRow ? [selfRow] : [];
    const rows = source.map((row) =>
      applyImportBookToRow(
        applyFuelForecastToRow(row, fuelByUserId.get(row.userId)),
        ingestionQuery.data?.get(row.userId) ?? null,
        ingestionQuery.isLoading
      )
    );
    // Page-local re-sort for metrics that depend on phased enrich (sales / ERP /
    // achievement / productivity). Calls / leads / hours / name already sorted
    // across the full filtered cohort before pagination.
    if (PAGE_LOCAL_SORT_METRICS.has(sortMetric)) {
      return sortTargetRows(rows, sortMetric);
    }
    return rows;
  }, [isMultiUser, enrichedPageRows, selfRow, sortMetric, fuelByUserId, ingestionQuery.data, ingestionQuery.isLoading]);

  const needsForex = useMemo(
    () => currencyViewNeedsRates(displayRows, currencyView),
    [displayRows, currencyView]
  );

  const exchangeRatesQuery = useExchangeRates(forexDate, {
    enabled: isTokenReady && !isSyncing && needsForex,
  });

  const exchangeRateMap = useMemo(
    () => buildExchangeRateMap(exchangeRatesQuery.data?.rates),
    [exchangeRatesQuery.data?.rates]
  );

  const displayRowsWithCurrency = useMemo(() => {
    let rows: ReportsTargetRow[];
    if (!needsForex) {
      rows = displayRows.map((row) =>
        applyCurrencyViewToRow(row, currencyView, exchangeRateMap)
      );
    } else if (exchangeRatesQuery.isLoading && !exchangeRatesQuery.data) {
      rows = displayRows;
    } else {
      rows = displayRows.map((row) =>
        applyCurrencyViewToRow(row, currencyView, exchangeRateMap)
      );
    }
    if (PAGE_LOCAL_SORT_METRICS.has(sortMetric)) {
      return sortTargetRows(rows, sortMetric);
    }
    return rows;
  }, [
    displayRows,
    currencyView,
    exchangeRateMap,
    needsForex,
    exchangeRatesQuery.isLoading,
    exchangeRatesQuery.data,
    sortMetric,
  ]);

  const teamMembersByLeaderId = useMemo(() => {
    const byId = new Map<number, ReportsTargetRow>();
    for (const row of cohortRows) {
      byId.set(
        row.userId,
        applyCurrencyViewToRow(row, currencyView, exchangeRateMap)
      );
    }
    for (const row of displayRowsWithCurrency) {
      byId.set(row.userId, row);
    }
    const teams = new Map<number, ReportsTargetRow[]>();
    for (const row of byId.values()) {
      const memberIds = row.managedStaffUids ?? [];
      if (memberIds.length === 0) continue;
      const members = memberIds
        .map((id) => byId.get(id))
        .filter((member): member is ReportsTargetRow => member != null && member.userId !== row.userId)
        .map((member) =>
          applyImportBookToRow(
            member,
            ingestionQuery.data?.get(member.userId) ?? member.importBook ?? null,
            ingestionQuery.isLoading && member.importBook == null
          )
        );
      if (members.length > 0) teams.set(row.userId, members);
    }
    return teams;
  }, [cohortRows, displayRowsWithCurrency, currencyView, exchangeRateMap, ingestionQuery.data, ingestionQuery.isLoading]);

  /** Keep detail dialog in sync when filter overlays update the same user row. */
  const detailRow = useMemo(() => {
    if (!selectedRow) return null;
    return (
      displayRowsWithCurrency.find((r) => r.ref === selectedRow.ref) ?? selectedRow
    );
  }, [selectedRow, displayRowsWithCurrency]);

  const hoursQueryError = rangeParams
    ? attendanceReportQuery.isError
      ? getQueryErrorMessage(attendanceReportQuery.error)
      : null
    : useAllTime
      ? isMultiUser
        ? payrollHoursQuery.isError
          ? getQueryErrorMessage(payrollHoursQuery.error)
          : null
        : selfAttMetricsQuery.isError
          ? getQueryErrorMessage(selfAttMetricsQuery.error)
          : null
      : null;

  const hoursQueryFetching = rangeParams
    ? attendanceReportQuery.isFetching && !attendanceReportQuery.isLoading
    : useAllTime
      ? isMultiUser
        ? payrollHoursQuery.isFetching && !payrollHoursQuery.isLoading
        : selfAttMetricsQuery.isFetching && !selfAttMetricsQuery.isLoading
      : false;

  /** Shell rows render as soon as the user list is ready — overlays enrich in place. */
  const isLoading = isMultiUser
    ? !isTokenReady ||
      isSyncing ||
      usersQuery.isLoading ||
      branchFilterPending
    : !isTokenReady || isSyncing || selfTargetQuery.isLoading;

  const errorMessage = isMultiUser
    ? usersQuery.isError
      ? getQueryErrorMessage(usersQuery.error)
      : engagementQuery.isError
        ? getQueryErrorMessage(engagementQuery.error)
        : travelQuery.isError
          ? getQueryErrorMessage(travelQuery.error)
          : hoursQueryError
    : selfTargetQuery.isError
      ? getQueryErrorMessage(selfTargetQuery.error)
      : engagementQuery.isError
        ? getQueryErrorMessage(engagementQuery.error)
        : travelQuery.isError
          ? getQueryErrorMessage(travelQuery.error)
          : hoursQueryError;

  const reviewStartYmd = useAllTime ? null : formatUtcYmd(startDate);
  const reviewEndYmd = useAllTime ? null : formatUtcYmd(endDate);

  const emptyMessage = useMemo(() => {
    if (errorMessage) return 'Targets did not load. Use Retry to fetch them again.';
    if (!isMultiUser) return 'You do not have personal performance targets set.';
    if (branchFilterPending) return 'Loading branch users…';
    if (geoFiltersActive && geoScopedBranches.length === 0) {
      return 'No branches in this region.';
    }
    if (debouncedSearch) return 'No matching users with performance targets.';
    if (branchFilter !== 'all' && userFilter !== 'all') {
      return 'No matching user in the selected branch with performance targets.';
    }
    if (branchFilter !== 'all') {
      const assignedOnBranch = branchScopedUsers.length > 0;
      const withTargets = cohortUsersForToolbar.length > 0;
      if (assignedOnBranch && !withTargets) {
        return 'Users are assigned to this branch, but none have performance targets (calls, visits, or leads).';
      }
      return 'No users with performance targets in this branch.';
    }
    if (userFilter !== 'all') {
      return 'Selected user has no performance targets in this cohort.';
    }
    if (scope === 'team') {
      return 'No managed team members with performance targets found.';
    }
    return 'No users with performance targets found.';
  }, [
    isMultiUser,
    branchFilterPending,
    debouncedSearch,
    branchFilter,
    userFilter,
    countryFilter,
    provinceFilter,
    geoFiltersActive,
    geoScopedBranches.length,
    scope,
    branchScopedUsers.length,
    cohortUsersForToolbar.length,
    errorMessage,
  ]);

  function handlePageSizeChange(size: ReportsPageSize) {
    setPageSize(size);
    try {
      localStorage.setItem(REPORTS_PAGE_SIZE_STORAGE_KEY, String(size));
    } catch {
      /* ignore */
    }
  }

  function handleRowClick(row: ReportsTargetRow) {
    setSelectedRow(row);
    setDetailOpen(true);
  }

  function resetDateToToday() {
    const t = orgToday();
    setStartDate(t);
    setEndDate(t);
    setUseAllTime(false);
  }

  function exportFileBaseName(): string {
    if (useAllTime) return 'loro-targets-all-time';
    return `loro-targets-${formatUtcYmd(startDate)}_${formatUtcYmd(endDate)}`;
  }

  function handleExportCsv() {
    if (displayRowsWithCurrency.length === 0) return;
    exportReportsTargets(displayRowsWithCurrency, 'csv', exportFileBaseName(), currencyView);
  }

  function handleExportExcel() {
    if (displayRowsWithCurrency.length === 0) return;
    exportReportsTargets(displayRowsWithCurrency, 'excel', exportFileBaseName(), currencyView);
  }

  function handleExportPdf() {
    if (displayRowsWithCurrency.length === 0) return;
    const rangeLabel = useAllTime
      ? 'All time'
      : `${formatUtcYmd(startDate)} to ${formatUtcYmd(endDate)}`;
    exportReportsTargets(
      displayRowsWithCurrency,
      'pdf',
      exportFileBaseName(),
      currencyView,
      `Activity report · ${rangeLabel}`
    );
  }

  async function handleExportTravel() {
    if (!rangeParams || travelExportLoading) return;
    const from = rangeParams.from;
    const to = rangeParams.to;
    const userUid =
      userFilter !== 'all' && Number.isFinite(Number(userFilter))
        ? Number(userFilter)
        : undefined;
    setTravelExportLoading(true);
    try {
      await downloadTravelExport(client, {
        from,
        to,
        ...(userUid != null ? { userUid } : {}),
        ...(branchIdFilter != null ? { branchId: branchIdFilter } : {}),
      });
    } finally {
      setTravelExportLoading(false);
    }
  }

  return (
    <div className="flex flex-col" data-slot="reports-targets-tab">
      <ReportsTargetsToolbar
        searchInput={searchInput}
        onSearchInputChange={setSearchInput}
        startDate={startDate}
        endDate={endDate}
        useAllTime={useAllTime}
        onRangeChange={({ start, end }) => {
          setStartDate(start);
          setEndDate(end);
          setUseAllTime(false);
        }}
        onSetUseAllTime={setUseAllTime}
        onResetDateRange={resetDateToToday}
        showSearch={isMultiUser}
        showDimensionFilters={isMultiUser}
        branches={geoScopedBranches}
        users={cohortUsersForToolbar}
        selectedCountry={countryFilter}
        onCountryChange={(country) => {
          setCountryFilter(country);
          setProvinceFilter('all');
          setBranchFilter('all');
          setUserFilter('all');
        }}
        selectedProvince={provinceFilter}
        onProvinceChange={(province) => {
          setProvinceFilter(province);
          setBranchFilter('all');
          setUserFilter('all');
        }}
        countryOptions={countryOptions}
        provinceOptions={provinceOptions}
        selectedBranchId={branchFilter}
        onBranchChange={(id) => {
          setBranchFilter(id);
          setUserFilter('all');
        }}
        selectedUserId={userFilter}
        onUserChange={setUserFilter}
        sortMetric={sortMetric}
        onSortMetricChange={setSortMetric}
        currencyView={currencyView}
        onCurrencyViewChange={setCurrencyView}
        onExportCsv={handleExportCsv}
        onExportExcel={handleExportExcel}
        onExportPdf={handleExportPdf}
        onExportTravel={handleExportTravel}
        exportDisabled={isLoading || displayRowsWithCurrency.length === 0}
        travelExportLoading={travelExportLoading}
        customerCategories={customerCategories}
        excludedCustomerCategoryIds={excludedCustomerCategories}
        onExcludedCustomerCategoriesChange={setExcludedCustomerCategories}
      />

      {errorMessage ? (
        <div className="mb-4">
          <QueryErrorBanner
            message={errorMessage}
            onRetry={() => {
              if (isMultiUser) void usersQuery.refetch();
              else void selfTargetQuery.refetch();
              if (rangeParams || engagementQueryParams) {
                void engagementQuery.refetch();
                void travelQuery.refetch();
                if (rangeParams) void attendanceReportQuery.refetch();
              }
              if (useAllTime) {
                if (isMultiUser) void payrollHoursQuery.refetch();
                else void selfAttMetricsQuery.refetch();
              }
            }}
          />
        </div>
      ) : null}

      <TargetsKpis
        rows={displayRowsWithCurrency}
        cohortSize={isMultiUser ? total : displayRowsWithCurrency.length}
        isLoading={isLoading}
      />

      <TargetsCharts rows={displayRowsWithCurrency} isLoading={isLoading} />

      <TargetsTableSection
        table={{
          rows: displayRowsWithCurrency,
          isLoading,
          onRowClick: handleRowClick,
          emptyMessage,
          currencyView,
          engagementOverlayPending,
          quotationEngagementPending,
          quotationEngagementError,
          hoursOverlayPending,
          travelOverlayPending,
          quotationCountAvailable,
          teamMembersByLeaderId,
        }}
        pagination={
          isMultiUser
            ? {
                page: safePage,
                totalPages,
                total,
                pageSize,
                isFetching:
                  (usersQuery.isFetching && !usersQuery.isLoading) ||
                  (engagementQuery.isFetching && !engagementQuery.isLoading) ||
                  (travelQuery.isFetching && !travelQuery.isLoading) ||
                  hoursQueryFetching ||
                  isEnriching,
                onPageChange: setPage,
                onPageSizeChange: handlePageSizeChange,
              }
            : undefined
        }
      />

      <ReportsTargetDetailDialog
        row={detailRow}
        open={detailOpen}
        onOpenChange={(open) => {
          setDetailOpen(open);
          if (!open) setSelectedRow(null);
        }}
        reviewStartYmd={reviewStartYmd}
        reviewEndYmd={reviewEndYmd}
        currencyView={currencyView}
        exchangeRateMap={exchangeRateMap}
      />
    </div>
  );
}
