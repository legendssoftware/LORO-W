'use client';

import { useEffect, useMemo, useSyncExternalStore, type ComponentType } from 'react';
import dynamic from 'next/dynamic';
import { useSearchParams } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import { LoadingSpinner } from '@/components/loading-spinner';
import { LazySection, SectionNav, scrollToSection, type SectionNavItem } from '@/components/dashboard-kit';
import type { ReportsSectionId } from '@/app/reports/lib/reports-registry';
import {
  chunkForSection,
  isDashboardAnchorId,
  visibleDashboardChunks,
  type DashboardChunkContext,
  type DashboardSectionId,
} from '../lib/dashboard-chunks';
import { DashboardSalesTrends } from './dashboard-sales-trends';

function SectionFallback() {
  return (
    <div className="flex min-h-[320px] items-center justify-center">
      <LoadingSpinner />
    </div>
  );
}

const ReportsOverviewTab = dynamic(
  () => import('@/app/reports/components/reports-overview-tab').then((mod) => mod.ReportsOverviewTab),
  { loading: SectionFallback }
);
const ReportsPolicyTab = dynamic(
  () => import('@/app/reports/components/reports-policy-tab').then((mod) => mod.ReportsPolicyTab),
  { loading: SectionFallback }
);
const ReportsTasksTab = dynamic(
  () => import('@/app/reports/components/reports-tasks-tab').then((mod) => mod.ReportsTasksTab),
  { loading: SectionFallback }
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

/** Anchor requested via `#id` or the legacy `/reports?tab=id` link; scrolls to it on arrival. */
function useRequestedAnchor(): string | null {
  const searchParams = useSearchParams();
  const legacyTab = searchParams.get('tab');
  const hash = useSyncExternalStore(
    subscribeToHash,
    () => window.location.hash.replace(/^#/, ''),
    () => ''
  );
  const requested = isDashboardAnchorId(hash) ? hash : isDashboardAnchorId(legacyTab) ? legacyTab : null;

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

interface DashboardReportChunksProps {
  scope: DashboardChunkContext['scope'];
  showSales: boolean;
}

/** Report chunks under one sticky nav. Each chunk mounts when scrolled near, or at once when deep-linked. */
export function DashboardReportChunks({ scope, showSales }: DashboardReportChunksProps) {
  const { t } = useTranslation('screens');
  const requested = useRequestedAnchor();
  // Old links such as `#policy` point at a section inside a chunk; mount that chunk straight away.
  // Retired hashes such as `#insights` stay on the dashboard and do not scroll to a missing section.
  const requestedChunk = requested == null ? null : chunkForSection(requested);

  const chunks = useMemo(
    () =>
      visibleDashboardChunks({
        scope,
        showSales,
      }),
    [scope, showSales]
  );

  const navItems = useMemo<SectionNavItem[]>(
    () => chunks.map((chunk) => ({ id: chunk.id, label: t(`dashboardHome.chunks.${chunk.id}`), icon: chunk.icon })),
    [chunks, t]
  );

  function renderSection(id: DashboardSectionId) {
    if (id === 'sales-trends') return <DashboardSalesTrends scope={scope} />;
    const SectionComponent = reportsSectionComponent(id);
    return <SectionComponent />;
  }

  return (
    <div className="space-y-6">
      <SectionNav
        items={navItems}
        ariaLabel={t('dashboardKit.sectionNav')}
        tourPrefix="reports-section"
        dataTour="reports-section-nav"
      />
      <div className="space-y-10">
        {chunks.map((chunk, index) => {
          return (
            <LazySection
              key={chunk.id}
              id={chunk.id}
              title={t(`dashboardHome.chunks.${chunk.id}`)}
              description={t(`dashboardHome.chunkHints.${chunk.id}`)}
              eager={index === 0 || requestedChunk === chunk.id}
              placeholder={<SectionFallback />}
              dataTour={`dashboard-chunk-${chunk.id}`}
            >
              <div className="space-y-8">
                {chunk.sections.map((section) => {
                  // A lone section shares the chunk anchor; a repeated id would break deep links.
                  const isLoneSection = chunk.sections.length === 1;
                  return (
                    <div
                      key={section.id}
                      id={isLoneSection ? undefined : section.id}
                      className="scroll-mt-16 space-y-3"
                    >
                      {isLoneSection ? null : (
                        <h3 className="text-sm font-semibold text-foreground">{t(`pages.reports.tabs.${section.id}`)}</h3>
                      )}
                      {renderSection(section.id)}
                    </div>
                  );
                })}
              </div>
            </LazySection>
          );
        })}
      </div>
    </div>
  );
}
