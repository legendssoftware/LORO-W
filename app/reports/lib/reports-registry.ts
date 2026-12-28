import { ClipboardList, ShieldCheck, Target } from 'lucide-react';

export type ReportsSectionId = 'targets' | 'policy' | 'tasks';

export interface ReportsSectionDefinition {
  id: ReportsSectionId;
  label: string;
  icon: typeof Target;
}

/** Report sections, in page order. Labels/descriptions live under `pages.reports.sections.<id>`. */
export const REPORTS_SECTIONS: readonly ReportsSectionDefinition[] = [
  {
    id: 'targets',
    label: 'Targets',
    icon: Target,
  },
  {
    id: 'policy',
    label: 'Policy',
    icon: ShieldCheck,
  },
  {
    id: 'tasks',
    label: 'Tasks & planning',
    icon: ClipboardList,
  },
] as const;

export function isReportsSectionId(value: string | null | undefined): value is ReportsSectionId {
  return REPORTS_SECTIONS.some((section) => section.id === value);
}

/** Deep link to a report section, now an anchor on the staff dashboard. */
export function reportsSectionHref(id: ReportsSectionId): string {
  return `/dashboard#${id}`;
}

export function reportsSubtitle(scope: 'org' | 'team' | 'self'): string {
  switch (scope) {
    case 'org':
      return 'Org performance targets, policy, and tasks and planning.';
    case 'team':
      return 'Your team performance targets, policy, and tasks and planning.';
    case 'self':
      return 'Your performance targets, policy, and tasks and planning for the selected period.';
    default: {
      const _exhaustive: never = scope;
      return _exhaustive;
    }
  }
}
