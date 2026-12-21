import { LineChart, Target, TrendingUp, type LucideIcon } from 'lucide-react';
import type { ReportsDataScope } from '@/lib/access';
import type { ReportsSectionId } from '@/app/reports/lib/reports-registry';

/** Everything a dashboard section needs to decide whether it renders for this viewer. */
export interface DashboardChunkContext {
  scope: ReportsDataScope;
  /** Sales KPI, pace and trend data applies to this viewer. */
  showSales: boolean;
}

export type DashboardSectionId = ReportsSectionId | 'sales-trends';

export interface DashboardSectionDefinition {
  id: DashboardSectionId;
  icon: LucideIcon;
  visible: (ctx: DashboardChunkContext) => boolean;
}

export type DashboardChunkId = 'sales-trends' | 'performance';

export interface DashboardChunkDefinition {
  id: DashboardChunkId;
  icon: LucideIcon;
  sections: readonly DashboardSectionDefinition[];
}

const always = () => true;

/**
 * Dashboard report chunks, in page order. Chunk and section titles live under
 * `dashboardHome.chunks.<id>` and `pages.reports.tabs.<id>`.
 */
export const DASHBOARD_CHUNKS: readonly DashboardChunkDefinition[] = [
  {
    id: 'sales-trends',
    icon: TrendingUp,
    sections: [{ id: 'sales-trends', icon: LineChart, visible: (ctx) => ctx.showSales }],
  },
  {
    id: 'performance',
    icon: Target,
    sections: [{ id: 'targets', icon: Target, visible: always }],
  },
];

export interface VisibleDashboardChunk extends DashboardChunkDefinition {
  sections: readonly DashboardSectionDefinition[];
}

/** Chunks with at least one visible section, keeping only the visible sections. */
export function visibleDashboardChunks(ctx: DashboardChunkContext): VisibleDashboardChunk[] {
  return DASHBOARD_CHUNKS.map((chunk) => ({
    ...chunk,
    sections: chunk.sections.filter((section) => section.visible(ctx)),
  })).filter((chunk) => chunk.sections.length > 0);
}

/** Retired report anchors that should still open the dashboard without a missing-section error. */
const RETIRED_ANCHORS = new Set(['leads-activity', 'insights', 'call-quality', 'policy', 'tasks']);

/** Chunk that contains a section id, used to map old `/reports#section` links. */
export function chunkForSection(sectionId: string): DashboardChunkId | null {
  if (RETIRED_ANCHORS.has(sectionId)) return null;
  for (const chunk of DASHBOARD_CHUNKS) {
    if (chunk.id === sectionId) return chunk.id;
    if (chunk.sections.some((section) => section.id === sectionId)) return chunk.id;
  }
  return null;
}

export function isDashboardAnchorId(value: string | null | undefined): boolean {
  return value != null && (chunkForSection(value) != null || RETIRED_ANCHORS.has(value));
}
