'use client';

import { useTranslation } from 'react-i18next';
import { useMemo, useState } from 'react';
import { CircleDot, MessageSquare, Plus } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import {
  useBranches,
  useSearchableUsersList,
  useSessionSync,
  useTokenReady,
} from '@/api/hooks';
import {
  useApproveLeaveMutation,
  useCancelLeaveMutation,
  useDeleteLeaveMutation,
  useLeaveInboxAll,
  useLeaveReport,
  useRejectLeaveMutation,
} from '@/api/hooks/use-leaves';
import type { LeaveRecord } from '@/api/types/leave';
import { FeatureDenied } from '@/components/feature-page';
import {
  COMPACT_MOBILE_ICON_CLASS,
  CompactMobileLabel,
} from '@/lib/compact-mobile-action';
import { Button } from '@/components/ui/button';
import {
  ListDateRangeFilter,
  createDefaultListDateRange,
  listDateRangeQuery,
  type ListDateRangeValue,
} from '@/components/filters/list-date-range-filter';
import { ResponsiveFilterToolbar } from '@/components/filters/responsive-filter-toolbar';
import {
  SearchableOptionListPicker,
  SearchableUserPicker,
  type SearchableOptionRow,
} from '@/components/filters/searchable-filter-comboboxes';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { IconField, IconTextarea } from '@/components/icon-field';
import { Input, filterToolbarSearchInputClassName } from '@/components/ui/input';
import { QueryErrorBanner } from '@/components/query-error-banner';
import {
  StandardListPagination,
  useStandardListPagination,
} from '@/components/standard-list';
import { canAccessLeave, canDecideLeave, canOnlySeeOwnLeave } from '@/lib/access';
import { filterGlyphNode } from '@/lib/filter-glyphs';
import { getErrorStatus, getQueryErrorMessage } from '@/lib/api/query-error';
import { appPageMainClass } from '@/lib/page-shell';
import { cn } from '@/lib/utils';
import { XIcon } from '@/lib/icons';
import toast from 'react-hot-toast';
import { LeaveTable } from './components/leave-table';
import { RequestLeaveDialog } from './components/request-leave-dialog';

const STATUSES = [
  'PENDING',
  'APPROVED',
  'REJECTED',
  'CANCELLED_BY_USER',
  'CANCELLED_BY_ADMIN',
  'TAKEN',
  'PARTIALLY_TAKEN',
] as const;

const LEAVE_PAGE_SIZE_KEY = 'loro:leave-page-size';

function leaveChartConfig(label: string): ChartConfig {
  return { count: { label, color: 'var(--chart-1)' } };
}

function personName(row: LeaveRecord): string {
  const owner = row.owner;
  if (!owner) return '—';
  return [owner.name, owner.surname].filter(Boolean).join(' ') || '—';
}

function leaveMatchesSearch(row: LeaveRecord, query: string, labels: { type: string; status: string }): boolean {
  if (!query) return true;
  const haystack = [
    personName(row),
    labels.type,
    labels.status,
    String(row.startDate).slice(0, 10),
    String(row.endDate).slice(0, 10),
    row.motivation ?? '',
  ]
    .join(' ')
    .toLowerCase();
  return haystack.includes(query);
}

export function LeaveContent() {
  const { t } = useTranslation('screens');
  const { isTokenReady } = useTokenReady();
  const { isSyncing: sessionLoading, backendUserData } = useSessionSync();
  const ready = isTokenReady && !sessionLoading;
  const accessLevel = backendUserData?.accessLevel;
  const ownOnly = canOnlySeeOwnLeave(accessLevel);
  const canDecide = canDecideLeave(accessLevel);

  const [status, setStatus] = useState('all');
  const [ownerUid, setOwnerUid] = useState('all');
  const [dateRange, setDateRange] = useState<ListDateRangeValue>(createDefaultListDateRange);
  const [searchQuery, setSearchQuery] = useState('');
  const { startDate, endDate } = listDateRangeQuery(dateRange);
  const [selected, setSelected] = useState<LeaveRecord | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [reason, setReason] = useState('');

  const {
    users: pickerUsers,
    searchQuery: userSearchQuery,
    setSearchQuery: setUserSearchQuery,
    isSearchLoading: isUserSearchLoading,
    bindUidChange,
  } = useSearchableUsersList({ limit: 200, enabled: ready && !ownOnly });
  const branchesQuery = useBranches({ enabled: ready && !ownOnly });
  const listQuery = useLeaveInboxAll(
    {
      status: status === 'all' ? undefined : status,
      ownerUid: !ownOnly && ownerUid !== 'all' ? Number(ownerUid) : undefined,
      startDate: startDate || undefined,
      endDate: endDate || undefined,
    },
    { enabled: ready }
  );
  const reportFrom = startDate || new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10);
  const reportTo = endDate || new Date().toISOString().slice(0, 10);
  const reportQuery = useLeaveReport(reportFrom, reportTo, { enabled: ready && !ownOnly });

  const approveMutation = useApproveLeaveMutation();
  const rejectMutation = useRejectLeaveMutation();
  const cancelMutation = useCancelLeaveMutation();
  const deleteMutation = useDeleteLeaveMutation();

  const leaveTypeLabel = (value: string) =>
    t(`leave.types.${value}`, { defaultValue: value });
  const leaveStatusLabel = (value: string) =>
    t(`leave.statuses.${value}`, { defaultValue: value });

  const filteredRows = useMemo(() => {
    const data = listQuery.data ?? [];
    const ownUid = backendUserData?.uid;
    const scoped =
      !ownOnly || ownUid == null
        ? data
        : data.filter((row) => row.owner?.uid === ownUid);
    const selectedOwnerUid = !ownOnly && ownerUid !== 'all' ? Number(ownerUid) : null;
    const byOwner =
      selectedOwnerUid == null || !Number.isInteger(selectedOwnerUid)
        ? scoped
        : scoped.filter((row) => row.owner?.uid === selectedOwnerUid);
    const query = searchQuery.trim().toLowerCase();
    if (!query) return byOwner;
    return byOwner.filter((row) =>
      leaveMatchesSearch(row, query, {
        type: t(`leave.types.${row.leaveType}`, { defaultValue: row.leaveType }),
        status: t(`leave.statuses.${row.status}`, { defaultValue: row.status }),
      })
    );
  }, [
    backendUserData,
    listQuery.data,
    ownOnly,
    ownerUid,
    searchQuery,
    t,
  ]);

  const resetKey = `${status}|${ownerUid}|${startDate ?? ''}|${endDate ?? ''}|${searchQuery}|${dateRange.useAllTime}`;
  const { page, pageSize, total, totalPages, pageItems, setPage, handlePageSizeChange } =
    useStandardListPagination({
      items: filteredRows,
      storageKey: LEAVE_PAGE_SIZE_KEY,
      resetKey,
    });

  if (ready && !canAccessLeave(accessLevel)) {
    return <FeatureDenied title={t('leave.title')} />;
  }

  async function runAction(action: 'approve' | 'reject' | 'cancel' | 'delete') {
    if (!selected) return;
    try {
      if (action === 'approve') await approveMutation.mutateAsync(selected.uid);
      if (action === 'reject') {
        if (!reason.trim()) {
          toast.error(t('leave.reasonRequired'));
          return;
        }
        await rejectMutation.mutateAsync({ ref: selected.uid, rejectionReason: reason.trim() });
      }
      if (action === 'cancel') {
        await cancelMutation.mutateAsync({
          ref: selected.uid,
          cancellationReason: reason.trim() || 'Cancelled',
        });
      }
      if (action === 'delete') await deleteMutation.mutateAsync(selected.uid);
      toast.success(t('leave.updated'));
      setSelected(null);
      setReason('');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('leave.couldNotUpdate'));
    }
  }

  const statusOptions: SearchableOptionRow[] = STATUSES.map((item) => ({
    value: item,
    label: leaveStatusLabel(item),
    icon: filterGlyphNode(item, 'leave'),
  }));
  const activeFilterCount =
    (status !== 'all' ? 1 : 0) +
    (!ownOnly && ownerUid !== 'all' ? 1 : 0) +
    (dateRange.useAllTime ? 0 : 1);

  const chartData = (reportQuery.data?.byStatus ?? []).map((item) => ({
    name: leaveStatusLabel(item.name),
    count: item.value,
  }));

  const statusCode = getErrorStatus(listQuery.error);
  const errorMessage =
    statusCode === 403
      ? 'Your organisation may need this feature enabled.'
      : getQueryErrorMessage(listQuery.error);

  function clearFilters() {
    setStatus('all');
    setOwnerUid('all');
    setDateRange(createDefaultListDateRange());
    setSearchQuery('');
  }

  const filters = (
    <>
      <SearchableOptionListPicker
        selectedValue={status}
        onValueChange={setStatus}
        options={statusOptions}
        placeholderLabelWhenAll={t('actions.allStatuses')}
        triggerIcon={<CircleDot className="text-muted-foreground" aria-hidden />}
        triggerClassName="md:w-[180px]"
      />
      {!ownOnly ? (
        <SearchableUserPicker
          users={pickerUsers}
          branches={branchesQuery.data ?? []}
          selectedUid={ownerUid}
          onUidChange={bindUidChange(setOwnerUid)}
          allOptionLabel={t('leave.allPeople')}
          triggerClassName="md:w-[200px]"
          searchPlaceholder={t('actions.searchUsers')}
          searchQuery={userSearchQuery}
          onSearchQueryChange={setUserSearchQuery}
          isSearchLoading={isUserSearchLoading}
        />
      ) : null}
      <ListDateRangeFilter value={dateRange} onChange={setDateRange} />
    </>
  );

  const searchField = (
    <div className="relative w-full min-w-0">
      <Input
        placeholder={t('leave.search')}
        value={searchQuery}
        onChange={(event) => setSearchQuery(event.target.value)}
        className={cn(filterToolbarSearchInputClassName, searchQuery && 'pr-8')}
      />
      {searchQuery ? (
        <button
          type="button"
          onClick={() => setSearchQuery('')}
          className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:bg-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label={t('actions.clearSearch')}
        >
          <XIcon className="size-4" />
        </button>
      ) : null}
    </div>
  );

  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col">
        <main className={cn(appPageMainClass, 'flex min-h-0 flex-1 flex-col overflow-hidden')}>
          <div className="mb-6 shrink-0" data-tour="leave-page-header">
            <h1 className="text-xl font-semibold text-foreground sm:text-2xl">{t('leave.title')}</h1>
            <p className="mt-1 text-xs text-muted-foreground sm:text-sm">{t('leave.description')}</p>
          </div>

          <div className="mb-4 shrink-0">
            <ResponsiveFilterToolbar
              filters={filters}
              activeFilterCount={activeFilterCount}
              onClearFilters={clearFilters}
              search={searchField}
              filtersProps={{ 'data-tour': 'leave-filters' }}
              actionsProps={{ 'data-tour': 'leave-actions' }}
              actions={
                <Button
                  compactMobile
                  type="button"
                  onClick={() => setCreateOpen(true)}
                  aria-label={t('leave.request')}
                >
                  <Plus className={COMPACT_MOBILE_ICON_CLASS} aria-hidden />
                  <CompactMobileLabel>{t('leave.request')}</CompactMobileLabel>
                </Button>
              }
            />
          </div>

          {listQuery.isError ? (
            <QueryErrorBanner
              className="mb-4 shrink-0"
              message={errorMessage}
              onRetry={() => void listQuery.refetch()}
            />
          ) : null}

          {!ownOnly && chartData.length > 0 ? (
            <ChartContainer config={leaveChartConfig(t('leave.requests'))} className="mb-4 h-48 w-full shrink-0">
              <BarChart data={chartData}>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="name" tickLine={false} axisLine={false} />
                <YAxis allowDecimals={false} width={32} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar dataKey="count" fill="var(--color-count)" radius={4} />
              </BarChart>
            </ChartContainer>
          ) : null}

          <div
            data-tour="leave-content"
            className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-border bg-card"
          >
            <div className="min-h-0 flex-1 overflow-y-auto">
              <LeaveTable
                rows={pageItems}
                isLoading={!ready || listQuery.isLoading}
                emptyMessage={t('leave.empty')}
                onSelect={setSelected}
              />
            </div>
            <StandardListPagination
              page={page}
              totalPages={totalPages}
              total={total}
              pageSize={pageSize}
              isFetching={listQuery.isFetching && !listQuery.isLoading}
              onPageChange={setPage}
              onPageSizeChange={handlePageSizeChange}
              dataTour="leave-pagination"
            />
          </div>
          <span className="sr-only" data-tour="leave-tips" aria-hidden>
            Tour tips
          </span>
        </main>
      </div>

      <RequestLeaveDialog open={createOpen} onOpenChange={setCreateOpen} />

      <Dialog open={selected != null} onOpenChange={(open) => { if (!open) setSelected(null); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>{t('leave.dialogTitle')}</DialogTitle></DialogHeader>
          {selected ? (
            <div className="space-y-2 text-sm">
              <p>{personName(selected)} · {leaveTypeLabel(selected.leaveType)}</p>
              <p>{String(selected.startDate).slice(0, 10)} – {String(selected.endDate).slice(0, 10)} · {leaveStatusLabel(selected.status)}</p>
              {selected.motivation ? <p>{selected.motivation}</p> : null}
              <IconField icon={MessageSquare} label={t('leave.reason')}>
                <IconTextarea
                  icon={MessageSquare}
                  value={reason}
                  placeholder={t('leave.reasonPlaceholder')}
                  className="min-h-32"
                  onChange={(event) => setReason(event.target.value)}
                />
              </IconField>
            </div>
          ) : null}
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={() => void runAction('cancel')}>{t('leave.cancelRequest')}</Button>
            {canDecide ? (
              <>
                <Button type="button" onClick={() => void runAction('approve')}>{t('actions.approve')}</Button>
                <Button type="button" variant="destructive" onClick={() => void runAction('reject')}>{t('actions.reject')}</Button>
                <Button type="button" variant="destructive" onClick={() => void runAction('delete')}>{t('actions.delete')}</Button>
              </>
            ) : null}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
