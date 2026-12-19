'use client';

import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { format } from 'date-fns';
import { Database, Link2, Loader2Icon, Phone, Timer } from 'lucide-react';
import { useBranches, useCalls, useSessionSync, useTokenReady, useUsers } from '@/api/hooks';
import type { CallRecordingListItem } from '@/api/types/calls';
import { getQueryErrorMessage } from '@/lib/api/query-error';
import { canAccessCallRecordings } from '@/lib/access';
import { useApiClient } from '@/api/hooks/use-api-client';
import toast from 'react-hot-toast';
import { QueryErrorBanner } from '@/components/query-error-banner';
import { LoadingSpinner } from '@/components/loading-spinner';
import { StandardEntityCard, StandardEntityGrid } from '@/components/standard-list';
import { Button } from '@/components/ui/button';
import {
  COMPACT_MOBILE_ICON_CLASS,
  CompactMobileLabel,
} from '@/lib/compact-mobile-action';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useIsMobile } from '@/hooks/use-mobile';
import {
  utcMonthStartThroughToday,
  utcRangeIsoFromUtcCalendarStoredRange,
  formatUtcYmd,
} from '@/lib/utils/overview-daily-summary';
import {
  buildCallPartyMatchIndex,
  matchAgentParty,
  matchClientParty,
} from '@/lib/utils/call-party-match';
import { CallDetailDialog } from './components/call-detail-dialog';
import { CallPartyLabel } from './components/call-party-label';
import {
  CallsFiltersBar,
  type CallsDirectionFilter,
  type CallsStatusFilter,
} from './components/calls-filters-bar';
import {
  CALLS_PAGE_SIZE_STORAGE_KEY,
  CallsListPagination,
  readStoredCallsPageSize,
  type CallsPageSize,
} from './components/calls-list-pagination';
import { ORIGIN_LABEL, normalizeOrigin, originVariant } from './origin-badge';
import {
  SEARCH_DEBOUNCE_MS,
  STATUS_LABEL,
  callDirectionIcon,
  callDirectionLabel,
  formatCallDuration,
  formatCallScore,
  isRetryableTranscriptStatus,
  normalizeCallDirection,
  transcriptActionIcon,
  transcriptStatusIcon,
} from './call-display';
import { getScoreColorClasses } from './lib/score-colors';
import { appPageMainClass } from '@/lib/page-shell';
import { cn } from '@/lib/utils';
import { useTranslation } from 'react-i18next';

/** Month-to-date UTC range, matching Visits/Leads default. */
function defaultCallsDateRange() {
  return utcMonthStartThroughToday();
}

export function CallsContent() {
  const { t } = useTranslation('screens');
  const isMobile = useIsMobile();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<CallsPageSize>(() => readStoredCallsPageSize());
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<CallsStatusFilter>('all');
  const [directionFilter, setDirectionFilter] = useState<CallsDirectionFilter>('all');
  const [selectedBranchId, setSelectedBranchId] = useState('all');
  const [startDate, setStartDate] = useState(() => defaultCallsDateRange().start);
  const [endDate, setEndDate] = useState(() => defaultCallsDateRange().end);
  const [useAllTime, setUseAllTime] = useState(false);
  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const searchParams = useSearchParams();
  const uidFromQuery = searchParams.get('uid')?.trim() || null;

  useEffect(() => {
    if (uidFromQuery) setSelectedUid(uidFromQuery);
  }, [uidFromQuery]);
  const { isTokenReady } = useTokenReady();
  const { backendUserData, isSyncing } = useSessionSync();
  const canView = canAccessCallRecordings(backendUserData?.accessLevel);
  const queriesEnabled = canView && isTokenReady && !isSyncing;

  useEffect(() => {
    const t = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, statusFilter, directionFilter, selectedBranchId, pageSize, startDate, endDate, useAllTime]);

  const dateParams = useMemo(() => {
    if (useAllTime) return { startDate: undefined, endDate: undefined };
    return utcRangeIsoFromUtcCalendarStoredRange(startDate, endDate);
  }, [useAllTime, startDate, endDate]);

  const parsedBranchId = Number.parseInt(selectedBranchId, 10);
  const branchId =
    selectedBranchId === 'all' || !Number.isInteger(parsedBranchId) || parsedBranchId <= 0
      ? undefined
      : parsedBranchId;

  const { data, isLoading, isError, isFetching, error, refetch } = useCalls(
    {
      page,
      limit: pageSize,
      search: debouncedSearch || undefined,
      status: statusFilter === 'all' ? undefined : statusFilter,
      callType: directionFilter === 'all' ? undefined : directionFilter,
      startDate: dateParams.startDate,
      endDate: dateParams.endDate,
      branchId,
    },
    { enabled: queriesEnabled },
  );
  const branchesQuery = useBranches({ enabled: queriesEnabled });
  const usersQuery = useUsers({ limit: 100, enabled: queriesEnabled });

  const rows = data?.data ?? [];
  const total = data?.meta?.total ?? 0;
  const totalPages = data?.meta?.totalPages ?? 0;
  const selectedRow = useMemo(
    () => rows.find((row) => row.uid === selectedUid) ?? null,
    [rows, selectedUid],
  );
  const matchIndex = useMemo(
    () => buildCallPartyMatchIndex(branchesQuery.data ?? [], usersQuery.data ?? []),
    [branchesQuery.data, usersQuery.data],
  );

  const mtd = utcMonthStartThroughToday();
  const isDefaultDateRange =
    !useAllTime &&
    formatUtcYmd(startDate) === formatUtcYmd(mtd.start) &&
    formatUtcYmd(endDate) === formatUtcYmd(mtd.end);
  const hasActiveFilters =
    Boolean(debouncedSearch) ||
    statusFilter !== 'all' ||
    directionFilter !== 'all' ||
    selectedBranchId !== 'all' ||
    !isDefaultDateRange;

  function handlePageSizeChange(size: CallsPageSize) {
    setPageSize(size);
    try {
      localStorage.setItem(CALLS_PAGE_SIZE_STORAGE_KEY, String(size));
    } catch {
      /* ignore */
    }
  }

  function handleResetDateRange() {
    const range = defaultCallsDateRange();
    setStartDate(range.start);
    setEndDate(range.end);
    setUseAllTime(false);
  }

  if (!isTokenReady || isSyncing) {
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <main className={cn(appPageMainClass, 'flex min-h-0 flex-1 flex-col overflow-hidden')}>
          <LoadingSpinner wrapperClassName="py-24" />
        </main>
      </div>
    );
  }

  if (!canView) {
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <main className={cn(appPageMainClass, 'flex min-h-0 flex-1 flex-col overflow-hidden')}>
          <h1 className="text-xl font-semibold">{t('pages.calls.title')}</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {t('pages.calls.denied')}
          </p>
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <main className={cn(appPageMainClass, 'flex min-h-0 flex-1 flex-col overflow-hidden')}>
        <div className="mb-6 flex shrink-0 flex-col gap-1" data-tour="calls-page-header">
          <h1 className="text-xl font-semibold text-foreground sm:text-2xl">{t('pages.calls.title')}</h1>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            {t('pages.calls.description')}
          </p>
        </div>

        {isError ? (
          <QueryErrorBanner
            className="mb-4 shrink-0"
            message={getQueryErrorMessage(error, 'Could not load call recordings. Try again.')}
            onRetry={() => void refetch()}
          />
        ) : null}

        <CallsFiltersBar
          searchInput={searchInput}
          onSearchInputChange={setSearchInput}
          statusFilter={statusFilter}
          onStatusFilterChange={setStatusFilter}
          directionFilter={directionFilter}
          onDirectionFilterChange={setDirectionFilter}
          selectedBranchId={selectedBranchId}
          onBranchIdChange={setSelectedBranchId}
          branches={branchesQuery.data ?? []}
          startDate={startDate}
          endDate={endDate}
          useAllTime={useAllTime}
          onRangeChange={(range) => {
            setStartDate(range.start);
            setEndDate(range.end);
          }}
          onUseAllTimeChange={setUseAllTime}
          onResetDateRange={handleResetDateRange}
          actions={<CallAdminActions />}
        />

        <div
          className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-border bg-card"
          data-tour="calls-table"
        >
          <div className="min-h-0 flex-1 overflow-y-auto">
            {isLoading ? (
              <div className="flex items-center justify-center py-16 text-sm text-muted-foreground">
                <Loader2Icon className="mr-2 size-4 animate-spin" aria-hidden />
                Loading recordings…
              </div>
            ) : rows.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 py-16 text-center">
                <Phone className="size-8 text-muted-foreground" aria-hidden />
                <p className="text-sm text-muted-foreground">
                  {hasActiveFilters
                    ? 'No call recordings match your filters.'
                    : 'No call recordings yet.'}
                </p>
              </div>
            ) : isMobile ? (
              <StandardEntityGrid dataTour="calls-grid" className="p-3 sm:grid-cols-1">
                {rows.map((row) => (
                  <CallMobileCard
                    key={row.uid}
                    row={row}
                    matchIndex={matchIndex}
                    onSelect={() => setSelectedUid(row.uid)}
                  />
                ))}
              </StandardEntityGrid>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('tables.when')}</TableHead>
                    <TableHead>{t('tables.origin')}</TableHead>
                    <TableHead>{t('tables.direction')}</TableHead>
                    <TableHead>{t('tables.agent')}</TableHead>
                    <TableHead>{t('tables.client')}</TableHead>
                    <TableHead>{t('tables.numbers')}</TableHead>
                    <TableHead>{t('tables.duration')}</TableHead>
                    <TableHead>{t('tables.score')}</TableHead>
                    <TableHead>{t('tables.transcript')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((row) => (
                    <CallTableRow
                      key={row.uid}
                      row={row}
                      matchIndex={matchIndex}
                      onSelect={() => setSelectedUid(row.uid)}
                    />
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
          <CallsListPagination
            page={page}
            totalPages={totalPages}
            total={total}
            pageSize={pageSize}
            isFetching={isFetching && !isLoading}
            onPageChange={setPage}
            onPageSizeChange={handlePageSizeChange}
          />
        </div>
      </main>

      <CallDetailDialog
        uid={selectedUid}
        open={Boolean(selectedUid)}
        onOpenChange={(open) => {
          if (!open) setSelectedUid(null);
        }}
        fallback={selectedRow}
        matchIndex={matchIndex}
      />
    </div>
  );
}

function CallMobileCard({
  row,
  matchIndex,
  onSelect,
}: {
  row: CallRecordingListItem;
  matchIndex: ReturnType<typeof buildCallPartyMatchIndex>;
  onSelect: () => void;
}) {
  const origin = normalizeOrigin(row.origin);
  const direction = normalizeCallDirection(row.callType);
  const DirectionIcon = callDirectionIcon(direction);
  const agent = matchAgentParty(row, matchIndex);
  const client = matchClientParty(row, matchIndex);
  const StatusIcon = isRetryableTranscriptStatus(row.transcriptStatus)
    ? transcriptActionIcon(row.transcriptStatus)
    : transcriptStatusIcon(row.transcriptStatus);

  return (
    <StandardEntityCard onClick={onSelect} className="gap-2">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-foreground">
            {row.startedAt ? format(new Date(row.startedAt), 'dd MMM yyyy HH:mm') : '—'}
          </p>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">
            {row.fromNumber || '—'} → {row.toNumber || '—'}
          </p>
        </div>
        <Badge variant={originVariant(origin)} className="shrink-0">
          {ORIGIN_LABEL[origin]}
        </Badge>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1">
          <DirectionIcon className="size-3.5 shrink-0" aria-hidden />
          {callDirectionLabel(direction, row.callType)}
        </span>
        <span className="inline-flex items-center gap-1 tabular-nums">
          <Timer className="size-3.5 shrink-0" aria-hidden />
          {formatCallDuration(row.durationSeconds)}
        </span>
        <span
          className={cn(
            'tabular-nums font-medium',
            getScoreColorClasses(Number(row.scoreOverall ?? 0)).text
          )}
        >
          {formatCallScore(row.scoreOverall)}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
        <span className="min-w-0 truncate">
          <span className="text-muted-foreground">Agent · </span>
          <CallPartyLabel party={agent} />
        </span>
        <span className="min-w-0 truncate">
          <span className="text-muted-foreground">Client · </span>
          <CallPartyLabel party={client} />
        </span>
      </div>
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
        {row.transcriptStatus === 'processing' ? (
          <Loader2Icon className="size-3.5 animate-spin" aria-hidden />
        ) : (
          <StatusIcon className="size-3.5" aria-hidden />
        )}
        {STATUS_LABEL[row.transcriptStatus]}
      </div>
    </StandardEntityCard>
  );
}

function CallTableRow({
  row,
  matchIndex,
  onSelect,
}: {
  row: CallRecordingListItem;
  matchIndex: ReturnType<typeof buildCallPartyMatchIndex>;
  onSelect: () => void;
}) {
  const origin = normalizeOrigin(row.origin);
  const direction = normalizeCallDirection(row.callType);
  const DirectionIcon = callDirectionIcon(direction);
  const agent = matchAgentParty(row, matchIndex);
  const client = matchClientParty(row, matchIndex);
  const StatusIcon = isRetryableTranscriptStatus(row.transcriptStatus)
    ? transcriptActionIcon(row.transcriptStatus)
    : transcriptStatusIcon(row.transcriptStatus);

  return (
    <TableRow className="cursor-pointer" onClick={onSelect}>
      <TableCell className="whitespace-nowrap">
        {row.startedAt ? format(new Date(row.startedAt), 'dd MMM yyyy HH:mm') : '—'}
      </TableCell>
      <TableCell>
        <Badge variant={originVariant(origin)}>{ORIGIN_LABEL[origin]}</Badge>
      </TableCell>
      <TableCell>
        <span className="inline-flex items-center gap-1.5">
          <DirectionIcon className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
          {callDirectionLabel(direction, row.callType)}
        </span>
      </TableCell>
      <TableCell>
        <CallPartyLabel party={agent} />
      </TableCell>
      <TableCell>
        <CallPartyLabel party={client} />
      </TableCell>
      <TableCell className="font-mono text-xs">
        {row.fromNumber || '—'} → {row.toNumber || '—'}
      </TableCell>
      <TableCell>
        <span className="inline-flex items-center gap-1.5 tabular-nums">
          <Timer className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
          {formatCallDuration(row.durationSeconds)}
        </span>
      </TableCell>
      <TableCell className={cn('tabular-nums font-medium', getScoreColorClasses(Number(row.scoreOverall ?? 0)).text)}>
        {formatCallScore(row.scoreOverall)}
      </TableCell>
      <TableCell>
        <Button
          type="button"
          size="sm"
          variant={isRetryableTranscriptStatus(row.transcriptStatus) ? 'outline' : 'ghost'}
          className="h-7 gap-1.5 px-2"
          onClick={(event) => {
            event.stopPropagation();
            onSelect();
          }}
        >
          {row.transcriptStatus === 'processing' ? (
            <Loader2Icon className="size-3.5 animate-spin" aria-hidden />
          ) : (
            <StatusIcon className="size-3.5" aria-hidden />
          )}
          {STATUS_LABEL[row.transcriptStatus]}
        </Button>
      </TableCell>
    </TableRow>
  );
}

function CallAdminActions() {
  const { t } = useTranslation('screens');
  const client = useApiClient();
  return (
    <>
      <Button
        compactMobile
        type="button"
        size="sm"
        variant="outline"
        aria-label={t('chrome.calls.backfill')}
        onClick={() => {
          void client.post('/calls/backfill').then(
            (res) => toast.success(res.data?.message || 'Backfill queued'),
            () => toast.error('Could not backfill calls')
          );
        }}
      >
        <Database className={COMPACT_MOBILE_ICON_CLASS} aria-hidden />
        <CompactMobileLabel>{t('chrome.calls.backfill')}</CompactMobileLabel>
      </Button>
      <Button
        compactMobile
        type="button"
        size="sm"
        variant="outline"
        aria-label={t('chrome.calls.relinkLeads')}
        onClick={() => {
          void client.post('/calls/relink-leads').then(
            (res) => toast.success(res.data?.message || 'Leads relinked'),
            () => toast.error('Could not relink leads')
          );
        }}
      >
        <Link2 className={COMPACT_MOBILE_ICON_CLASS} aria-hidden />
        <CompactMobileLabel>{t('chrome.calls.relinkLeads')}</CompactMobileLabel>
      </Button>
    </>
  );
}
