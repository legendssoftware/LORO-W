'use client';

import { useEffect, useMemo, useSyncExternalStore, type ComponentType } from 'react';
import dynamic from 'next/dynamic';
import { useSearchParams } from 'next/navigation';
import { useSessionSync } from '@/api/hooks';
import { LoadingSpinner } from '@/components/loading-spinner';
import { LazySection, SectionNav, scrollToSection, type SectionNavItem } from '@/components/dashboard-kit';
import { getReportsDataScope } from '@/lib/access';
import { appPageMainClass, appPageScrollWrapClass } from '@/lib/page-shell';
import { cn } from '@/lib/utils';
import { REPORTS_SECTIONS, isReportsSectionId, type ReportsSectionId } from './lib/reports-registry';
import { useTranslation } from 'react-i18next';

function ReportsSectionFallback() {
  return (
    <div className="flex min-h-[320px] items-center justify-center">
      <LoadingSpinner />
    </div>
  );
}

const ReportsOverviewTab = dynamic(
  () => import('./components/reports-overview-tab').then((mod) => mod.ReportsOverviewTab),
  { loading: ReportsSectionFallback },
);
const ReportsPolicyTab = dynamic(
  () => import('./components/reports-policy-tab').then((mod) => mod.ReportsPolicyTab),
  { loading: ReportsSectionFallback },
);
const ReportsTasksTab = dynamic(
  () => import('./components/reports-tasks-tab').then((mod) => mod.ReportsTasksTab),
  { loading: ReportsSectionFallback },
);
function reportsSectionComponent(id: ReportsSectionId): ComponentType {
  switch (id) {
    case 'targets':
      return ReportsOverviewTab;
    case 'policy':
      return ReportsPolicyTab;
    case 'tasks':
      return ReportsTasksTab;
    default: {
      const _exhaustive: never = id;
      return _exhaustive;
    }
  }
}

function subscribeToHash(onChange: () => void): () => void {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
}

/** Section requested via `#id` or the legacy `?tab=id` deep link; scrolls to it on arrival. */
function useRequestedSection(): ReportsSectionId | null {
  const searchParams = useSearchParams();
  const legacyTab = searchParams.get('tab');
  const hash = useSyncExternalStore(
    subscribeToHash,
    () => window.location.hash.replace(/^#/, ''),
    () => ''
  );
  const requested = isReportsSectionId(hash) ? hash : isReportsSectionId(legacyTab) ? legacyTab : null;

  useEffect(() => {
    if (!requested) return;
    if (legacyTab) {
      const url = new URL(window.location.href);
      url.searchParams.delete('tab');
      url.hash = requested;
      window.history.replaceState(null, '', url.toString());
    }
    const timer = window.setTimeout(() => scrollToSection(requested), 150);
    return () => window.clearTimeout(timer);
  }, [requested, legacyTab]);

  return requested;
}

export function ReportsContent() {
  const { t } = useTranslation('screens');
  const { backendUserData } = useSessionSync();
  const scope = getReportsDataScope(backendUserData?.accessLevel, backendUserData);
  const requestedSection = useRequestedSection();
  const subtitleKey =
    scope === 'org'
      ? 'pages.reports.subtitleOrg'
      : scope === 'team'
        ? 'pages.reports.subtitleTeam'
        : 'pages.reports.subtitleSelf';

  const navItems = useMemo<SectionNavItem[]>(
    () =>
      REPORTS_SECTIONS.map((section) => ({
        id: section.id,
        label: t(`pages.reports.tabs.${section.id}`),
        icon: section.icon,
      })),
    [t]
  );

  return (
    <div className={appPageScrollWrapClass} data-slot="reports-page">
      <main className={cn(appPageMainClass, 'flex min-h-0 flex-1 flex-col pt-0 md:pt-0')}>
        <div className="flex shrink-0 flex-col gap-1 pb-3 pt-4 md:pt-6" data-tour="reports-page-header">
          <h1 className="text-xl font-semibold text-foreground sm:text-2xl">{t('pages.reports.title')}</h1>
          <p className="text-xs text-muted-foreground sm:text-sm">{t(subtitleKey)}</p>
        </div>

        <SectionNav
          items={navItems}
          ariaLabel={t('dashboardKit.sectionNav')}
          tourPrefix="reports-section"
          dataTour="reports-section-nav"
          className="mb-6"
        />

        <div className="space-y-10">
          {REPORTS_SECTIONS.map((section, index) => {
            const SectionComponent = reportsSectionComponent(section.id);
            return (
              <LazySection
                key={section.id}
                id={section.id}
                title={t(`pages.reports.tabs.${section.id}`)}
                description={t(`pages.reports.sections.${section.id}`)}
                eager={index === 0 || requestedSection === section.id}
                placeholder={<ReportsSectionFallback />}
              >
                <SectionComponent />
              </LazySection>
            );
          })}
        </div>
      </main>
    </div>
  );
}
