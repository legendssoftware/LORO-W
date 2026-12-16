'use client';

import * as React from 'react';
import { format } from 'date-fns';
import { ListTodo, RefreshCw, UserPlus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
  DetailDialogCloseButton,
  DETAIL_DIALOG_CONTENT_CLASS,
} from '@/components/detail-dialog/detail-dialog-primitives';
import {
  SearchableOptionListPicker,
  type SearchableOptionRow,
} from '@/components/filters/searchable-filter-comboboxes';
import { useBranches } from '@/api/hooks/use-branches';
import {
  useCancelEnrollmentJobMutation,
  useEnrollmentJobsQuery,
  useRetryEnrollmentJobMutation,
  useViewBranchesQuery,
  useViewCamerasQuery,
} from '@/api/hooks/use-view-cameras';
import type { ViewEnrollmentJob } from '@/api/types/view';
import { buildViewBranchDisplayMap } from '@/lib/view-branch-display';
import { cn } from '@/lib/utils';

function statusBadgeClass(status: string): string {
  switch (status) {
    case 'pending':
      return 'border-amber-500 text-amber-700 dark:text-amber-400';
    case 'applied':
      return 'border-green-500 text-green-700 dark:text-green-400';
    case 'failed':
      return 'border-red-500 text-red-700 dark:text-red-400';
    case 'cancelled':
      return 'border-border text-muted-foreground';
    default:
      return 'border-border text-muted-foreground';
  }
}

function formatJobTime(value: string | null | undefined): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return format(date, 'MMM d, HH:mm');
}

export function EnrollmentJobsModal({
  open,
  onOpenChange,
  initialViewBranchId,
  onEnrollPeople,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialViewBranchId?: string | null;
  onEnrollPeople?: () => void;
}) {
  const { t } = useTranslation('screens');
  const camerasQuery = useViewCamerasQuery({ sync: false, enabled: open });
  const viewBranchesQuery = useViewBranchesQuery(open);
  const loroBranchesQuery = useBranches({ enabled: open });
  const [viewBranchId, setViewBranchId] = React.useState('');

  React.useEffect(() => {
    if (!open) return;
    if (initialViewBranchId) {
      setViewBranchId(initialViewBranchId);
      return;
    }
    setViewBranchId((prev) => prev);
  }, [open, initialViewBranchId]);

  const loroBranches = loroBranchesQuery.data ?? [];
  const viewBranches = viewBranchesQuery.data ?? [];
  const cameras = camerasQuery.data ?? [];

  const branchOptions = React.useMemo(() => {
    const ids = new Set<string>();
    for (const b of viewBranches) ids.add(b.id);
    for (const cam of cameras) {
      if (cam.viewBranchId) ids.add(cam.viewBranchId);
    }
    const displayMap = buildViewBranchDisplayMap(ids, loroBranches, viewBranches);
    const rows: SearchableOptionRow[] = Array.from(ids).map((id) => {
      const display = displayMap.get(id);
      return {
        value: id,
        label: display?.label ?? id,
        icon: (
          <span className="shrink-0 text-base leading-none" aria-hidden>
            {display?.flag ?? '🌍'}
          </span>
        ),
        searchExtra: id,
      };
    });
    rows.sort((a, b) => a.label.localeCompare(b.label));
    return rows;
  }, [viewBranches, cameras, loroBranches]);

  React.useEffect(() => {
    if (!open || viewBranchId || branchOptions.length === 0) return;
    setViewBranchId(branchOptions[0].value);
  }, [open, viewBranchId, branchOptions]);

  const jobsQuery = useEnrollmentJobsQuery(viewBranchId || null);
  const cancelJob = useCancelEnrollmentJobMutation(viewBranchId || null);
  const retryJob = useRetryEnrollmentJobMutation(viewBranchId || null);
  const jobs = jobsQuery.data ?? [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(DETAIL_DIALOG_CONTENT_CLASS, 'max-w-2xl')}
        showCloseButton={false}
      >
        <DetailDialogCloseButton />
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ListTodo className="size-5 shrink-0" aria-hidden />
            {t('pages.cameras.jobsModal.title')}
          </DialogTitle>
          <DialogDescription>
            {t('pages.cameras.jobsModal.description')}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label>{t('pages.cameras.jobsModal.branchLabel')}</Label>
            <SearchableOptionListPicker
              selectedValue={viewBranchId || '__none__'}
              onValueChange={(value) =>
                setViewBranchId(value === '__none__' ? '' : value)
              }
              options={branchOptions}
              includeAllOption={false}
              placeholderLabelWhenAll={t('pages.cameras.jobsModal.selectBranch')}
              searchPlaceholder={t('pages.cameras.jobsModal.searchBranches')}
              emptyMessage={t('pages.cameras.jobsModal.noBranches')}
              triggerClassName="w-full sm:w-full"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!viewBranchId || jobsQuery.isFetching}
              onClick={() => void jobsQuery.refetch()}
            >
              <RefreshCw className="size-4" />
              {t('pages.cameras.jobsModal.refresh')}
            </Button>
            {onEnrollPeople ? (
              <Button type="button" size="sm" onClick={onEnrollPeople}>
                <UserPlus className="size-4" />
                {t('pages.cameras.jobsModal.enrollPeople')}
              </Button>
            ) : null}
          </div>

          {!viewBranchId ? (
            <p className="text-sm text-muted-foreground">
              {t('pages.cameras.jobsModal.selectToLoad')}
            </p>
          ) : jobsQuery.isLoading ? (
            <p className="text-sm text-muted-foreground">
              {t('pages.cameras.jobsModal.loading')}
            </p>
          ) : jobs.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {t('pages.cameras.jobsModal.empty')}
            </p>
          ) : (
            <ul className="max-h-[min(50vh,28rem)] space-y-2 overflow-y-auto">
              {jobs.map((job) => (
                <EnrollmentJobRow
                  key={job.id}
                  job={job}
                  busy={cancelJob.isPending || retryJob.isPending}
                  onCancel={() => cancelJob.mutate(job.id)}
                  onRetry={() => retryJob.mutate(job.id)}
                />
              ))}
            </ul>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function EnrollmentJobRow({
  job,
  busy,
  onCancel,
  onRetry,
}: {
  job: ViewEnrollmentJob;
  busy: boolean;
  onCancel: () => void;
  onRetry: () => void;
}) {
  const { t } = useTranslation('screens');
  return (
    <li className="rounded-lg border border-border p-3 text-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium capitalize">
              {t(`pages.cameras.jobs.action.${job.action}`, {
                defaultValue: job.action,
              })}
            </span>
            <span className="truncate text-muted-foreground">{job.subject}</span>
            <Badge
              variant="outline"
              className={cn('text-[11px] capitalize', statusBadgeClass(job.status))}
            >
              {t(`pages.cameras.jobs.status.${job.status}`, {
                defaultValue: job.status,
              })}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            {t('pages.cameras.jobsModal.created', {
              time: formatJobTime(job.createdAt),
            })}
            {job.appliedAt
              ? ` · ${t('pages.cameras.jobsModal.updated', {
                  time: formatJobTime(job.appliedAt),
                })}`
              : ''}
          </p>
          {job.error ? (
            <p className="text-xs text-red-600 dark:text-red-400">{job.error}</p>
          ) : null}
        </div>
        <div className="flex shrink-0 gap-2">
          {job.status === 'pending' ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={busy}
              onClick={onCancel}
            >
              {t('pages.cameras.jobsModal.cancel')}
            </Button>
          ) : null}
          {job.status === 'failed' ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={busy}
              onClick={onRetry}
            >
              {t('pages.cameras.jobsModal.retry')}
            </Button>
          ) : null}
        </div>
      </div>
    </li>
  );
}
