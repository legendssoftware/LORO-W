'use client';

import { useTranslation } from 'react-i18next';
import { useSessionSync } from '@/api/hooks/use-session-sync';
import { useTokenReady } from '@/api/hooks/use-token-ready';
import { FeatureDenied, FeatureShell } from '@/components/feature-page';
import { CallQualitySettingsSection } from '@/components/settings/call-quality-settings-section';
import { canAccessOrgSettings } from '@/lib/access';

export function CallQualityContent() {
  const { t } = useTranslation('screens');
  const { isTokenReady } = useTokenReady();
  const { isSyncing: isLoading, backendUserData } = useSessionSync();
  const ready = isTokenReady && !isLoading;
  const orgRef = backendUserData?.organisationRef ?? '';
  const canManage = canAccessOrgSettings(backendUserData?.accessLevel);

  if (ready && !canManage) {
    return <FeatureDenied title={t('pages.callQuality.title')} />;
  }

  return (
    <FeatureShell
      tourId="callQuality"
      title={t('pages.callQuality.title')}
      description={t('pages.callQuality.description')}
      isLoading={!ready}
      isError={false}
      error={null}
      onRetry={() => undefined}
      isEmpty={ready && !orgRef}
      emptyMessage={t('pages.callQuality.missingOrg')}
    >
      {orgRef ? <CallQualitySettingsSection orgRef={orgRef} /> : null}
    </FeatureShell>
  );
}
