'use client';

// Asset transfer panel shown inside the asset detail dialog (feat/asset-transfer).
// Shows the ownership type, lets admin and owner change it, offers the Transfer action,
// shows a blocked state for user-owned and unclassified assets, and lists the transfer history.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { ArrowLeftRight } from 'lucide-react';
import type { AssetOwnershipType, AssetRecord, AssetTransferRecord } from '@/api/types/asset';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { useSearchableUsersList } from '@/api/hooks/use-searchable-users-list';
import {
  useAssetTransfers,
  useSetAssetOwnershipMutation,
  useTransferAssetMutation,
} from '@/api/hooks/use-asset-transfer';
import {
  canTransferAssets,
  isAssetTransferable,
  normaliseOwnership,
  transferBlockKey,
  transferErrorMessage,
} from '../lib/asset-transfer';

/** Formats a history date for display. */
function formatWhen(value: string | undefined, locale: string): string {
  if (!value) return '—';
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? '—' : parsed.toLocaleString(locale);
}

/** Lists transfer history rows. Used on the asset detail, the profile and the reports view. */
export function AssetTransferHistoryList({
  transfers,
  showAsset = false,
}: {
  transfers: AssetTransferRecord[];
  /** Show the asset name on each row, for profile and report lists that mix assets. */
  showAsset?: boolean;
}) {
  const { t, i18n } = useTranslation('screens');
  const locale = i18n.resolvedLanguage ?? i18n.language ?? 'en';
  if (transfers.length === 0) {
    return <p className="text-sm text-muted-foreground">{t('assets.transfer.historyEmpty')}</p>;
  }
  return (
    <ul className="space-y-2">
      {transfers.map((row) => (
        <li key={row.uid} className="rounded-md border border-border p-2 text-sm">
          {showAsset ? <div className="font-medium">{row.assetName || t('assets.assetNumber', { uid: row.assetUid })}</div> : null}
          <div>
            {t('assets.transfer.historyRow', {
              from: row.fromUserName || t('assets.transfer.noHolder'),
              to: row.toUserName || String(row.toUserUid),
            })}
          </div>
          <div className="text-xs text-muted-foreground">
            {formatWhen(row.createdAt, locale)}
            {row.transferredByName ? ` · ${t('assets.transfer.by', { name: row.transferredByName })}` : ''}
            {row.reason ? ` · ${row.reason}` : ''}
          </div>
        </li>
      ))}
    </ul>
  );
}

export function AssetTransferPanel({
  asset,
  accessLevel,
  onChanged,
}: {
  asset: AssetRecord;
  /** Signed-in user's access level. Only admin and owner see transfer and ownership controls. */
  accessLevel: string | null | undefined;
  /** Called after a successful transfer or ownership change so the parent can refresh its own state. */
  onChanged?: () => void;
}) {
  const { t } = useTranslation('screens');
  const canManageTransfer = canTransferAssets(accessLevel);
  const ownership = normaliseOwnership(asset.ownershipType);
  const transferable = isAssetTransferable(asset);
  const blockKey = transferBlockKey(asset);

  const historyQuery = useAssetTransfers(asset.uid);
  const ownershipMutation = useSetAssetOwnershipMutation();
  const transferMutation = useTransferAssetMutation();

  const [transferOpen, setTransferOpen] = useState(false);
  const [toUserUid, setToUserUid] = useState('');
  const [reason, setReason] = useState('');
  // Staff list for the new holder picker. Only loaded for admin and owner.
  const { users } = useSearchableUsersList({ enabled: canManageTransfer && transferOpen, limit: 100 });

  /** Label for the ownership marker. */
  const ownershipLabel =
    ownership === 'organisation'
      ? t('assets.transfer.ownershipOrganisation')
      : ownership === 'user'
        ? t('assets.transfer.ownershipUser')
        : t('assets.transfer.ownershipUnclassified');

  /** Saves a new ownership marker. */
  async function changeOwnership(value: string) {
    const next: AssetOwnershipType = value === 'organisation' || value === 'user' ? value : null;
    try {
      await ownershipMutation.mutateAsync({ uid: asset.uid, ownershipType: next });
      toast.success(t('assets.transfer.ownershipSaved'));
      onChanged?.();
    } catch (error) {
      toast.error(transferErrorMessage(error, t('assets.transfer.ownershipError')));
    }
  }

  /** Sends the transfer. The server applies the final ownership and permission checks. */
  async function submitTransfer() {
    const uid = Number(toUserUid);
    if (!Number.isInteger(uid) || uid <= 0) {
      toast.error(t('assets.transfer.chooseHolder'));
      return;
    }
    try {
      await transferMutation.mutateAsync({
        uid: asset.uid,
        payload: { toUserUid: uid, ...(reason.trim() ? { reason: reason.trim() } : {}) },
      });
      toast.success(t('assets.transfer.transferred'));
      setTransferOpen(false);
      setToUserUid('');
      setReason('');
      onChanged?.();
    } catch (error) {
      toast.error(transferErrorMessage(error, t('assets.transfer.transferError')));
    }
  }

  // The current holder cannot be picked as the new holder.
  const currentHolderUid = asset.owner?.uid;
  const holderOptions = users.filter((user) => user.uid !== currentHolderUid);

  return (
    <div className="space-y-3">
      <Separator />
      {/* Ownership type */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <span className="text-sm text-muted-foreground">{t('assets.transfer.ownership')}</span>
        {canManageTransfer ? (
          <Select
            value={ownership ?? 'unclassified'}
            onValueChange={changeOwnership}
            disabled={ownershipMutation.isPending}
          >
            <SelectTrigger className="w-full sm:w-64" aria-label={t('assets.transfer.ownership')}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="organisation">{t('assets.transfer.ownershipOrganisation')}</SelectItem>
              <SelectItem value="user">{t('assets.transfer.ownershipUser')}</SelectItem>
              <SelectItem value="unclassified">{t('assets.transfer.ownershipUnclassified')}</SelectItem>
            </SelectContent>
          </Select>
        ) : (
          <Badge variant="secondary">{ownershipLabel}</Badge>
        )}
      </div>

      {/* Transfer action, only for admin and owner */}
      {canManageTransfer ? (
        <div className="space-y-1">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!transferable || transferMutation.isPending}
            onClick={() => setTransferOpen(true)}
          >
            <ArrowLeftRight className="size-4" />
            {t('assets.transfer.action')}
          </Button>
          {/* Blocked state for user-owned and unclassified assets */}
          {blockKey ? <p className="text-xs text-muted-foreground">{t(`assets.transfer.${blockKey}`)}</p> : null}
        </div>
      ) : null}

      {/* Transfer history for this asset */}
      <div className="space-y-2">
        <div className="text-sm font-medium">{t('assets.transfer.history')}</div>
        {historyQuery.isLoading ? (
          <p className="text-sm text-muted-foreground">{t('assets.transfer.historyLoading')}</p>
        ) : historyQuery.isError ? (
          <p className="text-sm text-muted-foreground">{t('assets.transfer.historyError')}</p>
        ) : (
          <AssetTransferHistoryList transfers={historyQuery.data?.transfers ?? []} />
        )}
      </div>

      {/* Transfer dialog: pick the new holder and optionally give a reason */}
      <Dialog open={transferOpen} onOpenChange={setTransferOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('assets.transfer.dialogTitle')}</DialogTitle>
            <DialogDescription>{t('assets.transfer.dialogDescription')}</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label>{t('assets.transfer.newHolder')}</Label>
              <Select value={toUserUid} onValueChange={setToUserUid}>
                <SelectTrigger className="w-full" aria-label={t('assets.transfer.newHolder')}>
                  <SelectValue placeholder={t('assets.transfer.chooseHolder')} />
                </SelectTrigger>
                <SelectContent>
                  {holderOptions.map((user) => (
                    <SelectItem key={user.uid} value={String(user.uid)}>
                      {`${user.name ?? ''} ${user.surname ?? ''}`.trim() || user.email}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="asset-transfer-reason">{t('assets.transfer.reason')}</Label>
              <Input
                id="asset-transfer-reason"
                value={reason}
                maxLength={500}
                onChange={(event) => setReason(event.target.value)}
              />
            </div>
            <p className="text-xs text-muted-foreground">{t('assets.transfer.notifyNote')}</p>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setTransferOpen(false)}>
              {t('actions.cancel', { defaultValue: 'Cancel' })}
            </Button>
            <Button type="button" onClick={submitTransfer} disabled={transferMutation.isPending || !toUserUid}>
              {transferMutation.isPending ? t('assets.transfer.transferring') : t('assets.transfer.action')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
