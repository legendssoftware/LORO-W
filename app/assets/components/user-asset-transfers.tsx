'use client';

// Asset transfers to or from one user, shown on the staff user profile (feat/asset-transfer).
import { useTranslation } from 'react-i18next';
import { useUserAssetTransfers } from '@/api/hooks/use-asset-transfer';
import { AssetTransferHistoryList } from './asset-transfer-panel';

export function UserAssetTransfers({ userUid }: { userUid: number | null | undefined }) {
  const { t } = useTranslation('screens');
  const query = useUserAssetTransfers(userUid);
  if (userUid == null) return null;
  return (
    <section className="mt-6 rounded-lg border border-border p-4">
      <h2 className="mb-3 text-sm font-medium">{t('assets.transfer.profileTitle')}</h2>
      {query.isLoading ? (
        <p className="text-sm text-muted-foreground">{t('assets.transfer.historyLoading')}</p>
      ) : query.isError ? (
        <p className="text-sm text-muted-foreground">{t('assets.transfer.historyError')}</p>
      ) : (
        <AssetTransferHistoryList transfers={query.data?.transfers ?? []} showAsset />
      )}
    </section>
  );
}
