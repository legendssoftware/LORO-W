'use client';

// Organisation-wide asset transfer history for the reports (feat/asset-transfer).
// Shown on the Assets page to admin and owner, because there is no dedicated asset report screen.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { useOrganisationAssetTransfers } from '@/api/hooks/use-asset-transfer';
import { canTransferAssets } from '../lib/asset-transfer';
import { AssetTransferHistoryList } from './asset-transfer-panel';

export function AssetTransferReport({ accessLevel }: { accessLevel: string | null | undefined }) {
  const { t } = useTranslation('screens');
  // Only admin and owner can read the organisation transfer history on the server.
  const allowed = canTransferAssets(accessLevel);
  const [open, setOpen] = useState(false);
  const query = useOrganisationAssetTransfers(allowed && open);
  if (!allowed) return null;
  return (
    <section className="mt-6 rounded-lg border border-border p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-medium">{t('assets.transfer.reportTitle')}</h2>
        <Button type="button" variant="outline" size="sm" onClick={() => setOpen((value) => !value)}>
          {open ? t('assets.transfer.hide') : t('assets.transfer.show')}
        </Button>
      </div>
      {open ? (
        <div className="mt-3">
          {query.isLoading ? (
            <p className="text-sm text-muted-foreground">{t('assets.transfer.historyLoading')}</p>
          ) : query.isError ? (
            <p className="text-sm text-muted-foreground">{t('assets.transfer.historyError')}</p>
          ) : (
            <AssetTransferHistoryList transfers={query.data?.transfers ?? []} showAsset />
          )}
        </div>
      ) : null}
    </section>
  );
}
