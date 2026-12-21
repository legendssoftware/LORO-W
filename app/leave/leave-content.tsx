'use client';

import { useTranslation } from 'react-i18next';
import { useMemo, useState } from 'react';
import { CircleDot, MessageSquare, Plus, UserRound } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import { useSessionSync, useTokenReady, useUsers } from '@/api/hooks';
import {
  useApproveLeaveMutation,
  useCancelLeaveMutation,
  useDeleteLeaveMutation,
  useLeaveInbox,
  useLeaveReport,
  useRejectLeaveMutation,
} from '@/api/hooks/use-leaves';
import type { LeaveRecord } from '@/api/types/leave';
import { FeatureDenied, FeatureShell } from '@/components/feature-page';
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
import { IconField, IconInput } from '@/components/icon-field';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { canAccessLeave, canDecideLeave, canOnlySeeOwnLeave } from '@/lib/access';
import { filterGlyphNode } from '@/lib/filter-glyphs';
import toast from 'react-hot-toast';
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

function leaveChartConfig(label: string): ChartConfig {
  return { count: { label, color: 'var(--chart-1)' } };
}

function personName(row: LeaveRecord): string {
  const owner = row.owner;
  if (!owner) return '—';
  return [owner.name, owner.surname].filter(Boolean).join(' ') || '—';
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
  const { startDate, endDate } = listDateRangeQuery(dateRange);
  const [selected, setSelected] = useState<LeaveRecord | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [reason, setReason] = useState('');

  const usersQuery = useUsers({ enabled: ready && !ownOnly, limit: 200 });
  const listQuery = useLeaveInbox(
    {
      status: status === 'all' ? undefined : status,
      ownerUid: !ownOnly && ownerUid !== 'all' ? Number(ownerUid) : undefined,
      startDate: startDate || undefined,
      endDate: endDate || undefined,
      page: 1,
      limit: 50,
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

  const rows = useMemo(() => {
    const data = listQuery.data?.data ?? [];
    if (!ownOnly || backendUserData?.uid == null) return data;
    return data.filter((row) => row.owner?.uid === backendUserData.uid);
  }, [backendUserData?.uid, listQuery.data?.data, ownOnly]);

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

  const leaveTypeLabel = (value: string) =>
    t(`leave.types.${value}`, { defaultValue: value });
  const leaveStatusLabel = (value: string) =>
    t(`leave.statuses.${value}`, { defaultValue: value });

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

  return (
    <>
      <FeatureShell
        tourId="leave"
        title={t('leave.title')}
        description={t('leave.description')}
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
        collapseFiltersOnMobile
        activeFilterCount={activeFilterCount}
        onClearFilters={() => {
          setStatus('all');
          setOwnerUid('all');
          setDateRange(createDefaultListDateRange());
        }}
        filters={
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
                users={usersQuery.data ?? []}
                branches={[]}
                showBranchSubtitle={false}
                selectedUid={ownerUid}
                onUidChange={setOwnerUid}
                allOptionLabel={t('leave.allPeople')}
                triggerClassName="md:w-[200px]"
              />
            ) : null}
            <ListDateRangeFilter value={dateRange} onChange={setDateRange} />
          </>
        }
        isLoading={!ready || listQuery.isLoading}
        isError={listQuery.isError}
        error={listQuery.error}
        onRetry={() => void listQuery.refetch()}
        isEmpty={rows.length === 0}
        emptyMessage={t('leave.empty')}
      >
        {!ownOnly && chartData.length > 0 ? (
          <ChartContainer config={leaveChartConfig(t('leave.requests'))} className="h-48 w-full">
            <BarChart data={chartData}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="name" tickLine={false} axisLine={false} />
              <YAxis allowDecimals={false} width={32} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Bar dataKey="count" fill="var(--color-count)" radius={4} />
            </BarChart>
          </ChartContainer>
        ) : null}
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('leave.person')}</TableHead>
              <TableHead>{t('leave.type')}</TableHead>
              <TableHead>{t('leave.dates')}</TableHead>
              <TableHead>{t('leave.status')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.uid} className="cursor-pointer" onClick={() => setSelected(row)}>
                <TableCell>
                  <span className="flex items-center gap-2">
                    <UserRound className="size-4 text-muted-foreground" aria-hidden />
                    {personName(row)}
                  </span>
                </TableCell>
                <TableCell>{leaveTypeLabel(row.leaveType)}</TableCell>
                <TableCell>{String(row.startDate).slice(0, 10)} – {String(row.endDate).slice(0, 10)}</TableCell>
                <TableCell>{leaveStatusLabel(row.status)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </FeatureShell>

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
                <IconInput icon={MessageSquare} value={reason} placeholder={t('leave.reasonPlaceholder')} onChange={(event) => setReason(event.target.value)} />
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
