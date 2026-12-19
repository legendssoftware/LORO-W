'use client';

import Link from 'next/link';
import { Plus } from 'lucide-react';
import { useSessionSync } from '@/api/hooks';
import { isClientMode } from '@/lib/user-mode';
import { cn } from '@/lib/utils';
import { appPageMainClass, appPageScrollWrapClass } from '@/lib/page-shell';
import { ClientPortalLoading } from '@/app/client-portal/components/client-portal-loading';
import { ClientOrdersContent } from '@/app/client-portal/components/client-orders-content';
import { Button } from '@/components/ui/button';
import { CompactMobileLabel, COMPACT_MOBILE_ICON_CLASS } from '@/lib/compact-mobile-action';
import { useTranslation } from 'react-i18next';

export function OrdersContent() {
  const { t } = useTranslation('screens');
  const { backendUserData: profile } = useSessionSync();

  if (!isClientMode(profile)) {
    return (
      <main className={appPageMainClass}>
        <p className="text-muted-foreground">Orders are available for client portal users.</p>
      </main>
    );
  }

  return (
    <div className={appPageScrollWrapClass}>
      <main className={appPageMainClass}>
        <div
          className="mb-6 flex shrink-0 flex-col gap-4 sm:flex-row sm:items-start sm:justify-between"
          data-tour="orders-page-header"
        >
          <div>
            <h1 className="text-xl font-semibold text-foreground sm:text-2xl">{t('pages.orders.title')}</h1>
            <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
              {t('pages.orders.description')}
            </p>
          </div>
          <Button
            asChild
            compactMobile
            data-tour="orders-new"
            className={cn(
              'shrink-0 self-start border-0 !rounded',
              'bg-violet-600 text-white hover:bg-violet-700',
              'dark:bg-violet-600 dark:text-white dark:hover:bg-violet-500',
              '[&_svg]:text-white focus-visible:ring-violet-500/40'
            )}
            aria-label="New Order"
          >
            <Link href="/store">
              <Plus className={COMPACT_MOBILE_ICON_CLASS} aria-hidden />
              <CompactMobileLabel>New Order</CompactMobileLabel>
            </Link>
          </Button>
        </div>
        <ClientPortalLoading>
          {(client) => <ClientOrdersContent client={client} />}
        </ClientPortalLoading>
      </main>
    </div>
  );
}
