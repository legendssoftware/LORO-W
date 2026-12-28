'use client';

import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { formatNavIntelBadge, NAV_INTEL_SECTIONS, type NavIntelSection } from '@/api/endpoints/nav-intel';
import { useNavIntelCounts } from '@/api/hooks';
import { Card } from '@/components/ui/card';

const SECTION_PATH: Record<NavIntelSection, string> = {
  claims: '/claims',
  approvals: '/approvals',
  staff: '/staff',
  planning: '/planning',
  deliveries: '/deliveries',
};

/**
 * Landing strip: the same unread counts as the sidebar, so the user can see
 * where to start and what still needs them.
 */
export function DashboardNeedsYou() {
  const { t } = useTranslation('screens');
  const query = useNavIntelCounts();
  const items = NAV_INTEL_SECTIONS.map((section) => ({
    section,
    path: SECTION_PATH[section],
    badge: formatNavIntelBadge(query.data?.[section]),
    count: query.data?.[section] ?? 0,
  })).filter((item) => item.badge != null);

  if (query.isLoading) {
    return (
      <Card className="p-4 shadow-sm" data-tour="dashboard-needs-you">
        <p className="text-sm text-muted-foreground">{t('dashboardHome.needs.loading')}</p>
      </Card>
    );
  }

  return (
    <Card className="p-4 shadow-sm" data-tour="dashboard-needs-you">
      <div className="mb-3">
        <h2 className="text-sm font-semibold text-foreground">{t('dashboardHome.needs.title')}</h2>
        <p className="text-xs text-muted-foreground">{t('dashboardHome.needs.hint')}</p>
      </div>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t('dashboardHome.needs.clear')}</p>
      ) : (
        <ul className="flex flex-wrap gap-2">
          {items.map((item) => (
            <li key={item.section}>
              <Link
                href={item.path}
                className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-3 py-1.5 text-sm font-medium text-foreground hover:bg-accent"
              >
                {t(`dashboardHome.needs.${item.section}`)}
                <span
                  className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1.5 text-[10px] font-semibold leading-none text-white"
                  aria-label={t('dashboardHome.needs.count', { count: item.count })}
                >
                  {item.badge}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
