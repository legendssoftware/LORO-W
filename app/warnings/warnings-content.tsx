'use client';

import { useState } from 'react';
import { AlertTriangle, CircleDot, Plus } from 'lucide-react';
import { useSessionSync, useTokenReady, useUsers } from '@/api/hooks';
import {
  useDeleteWarningMutation,
  useUpdateWarningMutation,
  useWarningsInbox,
} from '@/api/hooks/use-warnings';
import type { WarningRecord, WarningStatus } from '@/api/types/warnings';
import { FeatureDenied, FeatureShell } from '@/components/feature-page';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { IconField, IconInput } from '@/components/icon-field';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { canAccessWarnings, canDeleteWarnings } from '@/lib/access';
import { IssueWarningDialog } from './components/issue-warning-dialog';
import { filterGlyphNode } from '@/lib/filter-glyphs';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import {
  COMPACT_MOBILE_ICON_CLASS,
  CompactMobileLabel,
} from '@/lib/compact-mobile-action';

const STATUSES: WarningStatus[] = ['ACTIVE', 'EXPIRED', 'REVOKED'];

function personName(row: WarningRecord): string {
  const owner = row.owner;
  if (!owner) return '—';
  return [owner.name, owner.surname].filter(Boolean).join(' ') || '—';
}

export function WarningsContent() {
  const { t } = useTranslation('screens');
  const { isTokenReady } = useTokenReady();
  const { isSyncing: sessionLoading, backendUserData } = useSessionSync();
  const ready = isTokenReady && !sessionLoading;
  const [status, setStatus] = useState('all');
  const [selected, setSelected] = useState<WarningRecord | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [editReason, setEditReason] = useState('');

  const usersQuery = useUsers({ enabled: ready, limit: 200 });
  const listQuery = useWarningsInbox(
    { status: status === 'all' ? undefined : status, limit: 50 },
    { enabled: ready }
  );
  const updateMutation = useUpdateWarningMutation(null);
  const deleteMutation = useDeleteWarningMutation();
  const rows = listQuery.data?.warnings ?? [];

  if (ready && !canAccessWarnings(backendUserData?.accessLevel)) {
    return <FeatureDenied title={t('pages.warnings.title')} />;
  }

  async function saveEdit() {
    if (!selected) return;
    try {
      await updateMutation.mutateAsync({
        warningUid: selected.uid,
        payload: { reason: editReason.trim() || selected.reason },
      });
      setSelected(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('warnings.couldNotUpdate'));
    }
  }

  async function remove() {
    if (!selected) return;
    try {
      await deleteMutation.mutateAsync(selected.uid);
      toast.success(t('warnings.deleted'));
      setSelected(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('warnings.couldNotDelete'));
    }
  }

  const warningStatusLabel = (value: string) =>
    t(`warnings.status.${value}`, { defaultValue: value });
  const warningSeverityLabel = (value: string) =>
    t(`warnings.severity.${value}`, { defaultValue: value });

  return (
    <>
      <FeatureShell
        tourId="warnings"
        title={t('pages.warnings.title')}
        description={t('pages.warnings.description')}
        actions={
          <Button
            compactMobile
            type="button"
            onClick={() => setCreateOpen(true)}
            aria-label={t('warnings.issueWarning')}
          >
            <Plus className={COMPACT_MOBILE_ICON_CLASS} aria-hidden />
            <CompactMobileLabel>{t('warnings.issueWarning')}</CompactMobileLabel>
          </Button>
        }
        filters={
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="w-[180px] gap-2">
              {status === 'all'
                ? <CircleDot className="size-4 text-muted-foreground" aria-hidden />
                : filterGlyphNode(status, 'warning')}
              <SelectValue placeholder={t('forms.warnings.allStatuses')} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">
                <CircleDot className="size-4 text-muted-foreground" aria-hidden />
                {t('forms.warnings.allStatuses')}
              </SelectItem>
              {STATUSES.map((item) => (
                <SelectItem key={item} value={item}>
                  {filterGlyphNode(item, 'warning')}
                  {warningStatusLabel(item)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
        isLoading={!ready || listQuery.isLoading}
        isError={listQuery.isError}
        error={listQuery.error}
        onRetry={() => void listQuery.refetch()}
        isEmpty={rows.length === 0}
        emptyMessage={t('warnings.empty')}
      >
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('tables.person')}</TableHead>
              <TableHead>{t('tables.severity')}</TableHead>
              <TableHead>{t('tables.status')}</TableHead>
              <TableHead>{t('tables.reason')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow
                key={row.uid}
                className="cursor-pointer"
                onClick={() => {
                  setSelected(row);
                  setEditReason(row.reason);
                }}
              >
                <TableCell>
                  <span className="flex items-center gap-2">
                    <AlertTriangle className="size-4 text-muted-foreground" aria-hidden />
                    {personName(row)}
                  </span>
                </TableCell>
                <TableCell>{warningSeverityLabel(row.severity)}</TableCell>
                <TableCell>{warningStatusLabel(row.status)}</TableCell>
                <TableCell className="max-w-xs truncate">{row.reason}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </FeatureShell>

      <IssueWarningDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        users={usersQuery.data ?? []}
      />

      <Dialog open={selected != null} onOpenChange={(open) => { if (!open) setSelected(null); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>{t('warnings.warningTitle')}</DialogTitle></DialogHeader>
          {selected ? (
            <div className="space-y-2 text-sm">
              <p>{personName(selected)} · {warningSeverityLabel(selected.severity)} · {warningStatusLabel(selected.status)}</p>
              <IconField icon={AlertTriangle} label={t('forms.warnings.reason')}>
                <IconInput icon={AlertTriangle} value={editReason} placeholder={t('forms.warnings.reasonUpdatePlaceholder')} onChange={(event) => setEditReason(event.target.value)} />
              </IconField>
            </div>
          ) : null}
          <DialogFooter>
            <Button type="button" onClick={() => void saveEdit()} disabled={updateMutation.isPending}>{t('actions.save')}</Button>
            {canDeleteWarnings(backendUserData?.accessLevel) ? (
              <Button type="button" variant="destructive" onClick={() => void remove()}>{t('actions.delete')}</Button>
            ) : null}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
