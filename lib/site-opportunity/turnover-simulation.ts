import type { CaptureTimelinePoint, SiteOpportunityZone } from '@/api/types/site-opportunity';
import { potentialMidZAR } from '@/lib/site-opportunity/format-potential';

export type TurnoverScenarioKey =
  | 'conservative'
  | 'expected'
  | 'strong'
  | 'marketLeader';

export interface TurnoverScenario {
  key: TurnoverScenarioKey;
  label: string;
  monthlyZAR: number;
  annualZAR: number;
}

export interface TurnoverMilestone {
  label: string;
  month: number;
  /** Inclusive lower bound of this period in months open (0-based). */
  fromMonth: number;
  lowMonthlyZAR: number;
  midMonthlyZAR: number;
  highMonthlyZAR: number;
}

export type ProjectionTrafficStatus = 'green' | 'yellow' | 'red' | 'neutral';

export interface PeriodProjectionStatus {
  monthsOpen: number | null;
  openingDate: string | null;
  /** Index into milestones for the branch's current age period. */
  currentMilestoneIndex: number | null;
  currentMilestone: TurnoverMilestone | null;
  /** Age-matched Expected (mid) monthly projection. */
  projectedExpectedZAR: number | null;
  projectedLowZAR: number | null;
  projectedHighZAR: number | null;
  /**
   * Green: actual ≥ Expected · Yellow: Low ≤ actual < Expected · Red: actual < Low.
   * Neutral when opening date or actual is missing.
   */
  status: ProjectionTrafficStatus;
}

export interface ProductMixLine {
  category: string;
  pct: number;
  monthlyZAR: number;
}

export interface TurnoverSimulation {
  scenarios: TurnoverScenario[];
  milestones: TurnoverMilestone[];
  productMix: ProductMixLine[];
  matureMidMonthlyZAR: number;
  matureMidAnnualZAR: number;
  listSubtitleMonthlyZAR: number;
  /** Model mature mid monthly — never overridden by ERP actual. */
  simulatedMonthlyZAR: number;
  actualMonthlyZAR?: number | null;
  actualRevenueMonthLabel?: string | null;
  varianceZAR?: number | null;
  variancePct?: number | null;
  repsRequired?: number | null;
  repTargetMonthlyZAR?: number | null;
  periodStatus: PeriodProjectionStatus;
}

/** BitDrywall product mix (memo reference) applied to projected mid mature monthly revenue. */
export const PRODUCT_MIX_PCT: readonly { category: string; pct: number }[] = [
  { category: 'Gypsum boards', pct: 35 },
  { category: 'Ceiling systems', pct: 20 },
  { category: 'Drywall steel', pct: 15 },
  { category: 'Insulation', pct: 10 },
  { category: 'Adhesives & chemicals (FuseChem)', pct: 10 },
  { category: 'Doors, accessories & others', pct: 10 },
];

const MILESTONE_MONTHS: readonly {
  label: string;
  month: number;
  fromMonth: number;
}[] = [
  { label: '0–5 months', month: 5, fromMonth: 0 },
  { label: '6–12 months', month: 12, fromMonth: 6 },
  { label: '13–18 months', month: 18, fromMonth: 13 },
  { label: '19–24 months', month: 24, fromMonth: 19 },
  { label: '25–36 months', month: 36, fromMonth: 25 },
];

function interpolateTimelinePoint(
  timeline: CaptureTimelinePoint[],
  month: number,
): CaptureTimelinePoint | null {
  if (timeline.length === 0) return null;

  const exact = timeline.find((point) => point.month === month);
  if (exact) return exact;

  let lower = timeline[0]!;
  let upper = timeline[timeline.length - 1]!;

  for (const point of timeline) {
    if (point.month <= month) lower = point;
    if (point.month >= month) {
      upper = point;
      break;
    }
  }

  if (lower.month === upper.month) return lower;

  const span = upper.month - lower.month;
  const t = span > 0 ? (month - lower.month) / span : 0;
  const lerp = (a: number, b: number) => a + (b - a) * t;

  return {
    month,
    captureMidPct: lerp(lower.captureMidPct, upper.captureMidPct),
    revenueLowZAR: lerp(lower.revenueLowZAR, upper.revenueLowZAR),
    revenueMidZAR: lerp(lower.revenueMidZAR, upper.revenueMidZAR),
    revenueHighZAR: lerp(lower.revenueHighZAR, upper.revenueHighZAR),
  };
}

function timelinePointAtMonth(
  timeline: CaptureTimelinePoint[],
  month: number,
): CaptureTimelinePoint | null {
  return interpolateTimelinePoint(timeline, month);
}

function strongMonthlyZAR(lowMonthly: number, highMonthly: number): number {
  return lowMonthly + (highMonthly - lowMonthly) * 0.75;
}

/** Whole months since opening date (UTC calendar months), clamped at 0. */
export function monthsOpenSince(openingDate: string | null | undefined, asOf = new Date()): number | null {
  if (!openingDate?.trim()) return null;
  const opened = new Date(`${openingDate.trim().slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(opened.getTime())) return null;
  const months =
    (asOf.getUTCFullYear() - opened.getUTCFullYear()) * 12 +
    (asOf.getUTCMonth() - opened.getUTCMonth());
  return Math.max(0, months);
}

/** Pick the milestone band that contains `monthsOpen` (0–5, 6–12, …). */
export function milestoneIndexForMonthsOpen(
  monthsOpen: number,
  milestones: readonly Pick<TurnoverMilestone, 'fromMonth' | 'month'>[],
): number {
  if (milestones.length === 0) return -1;
  for (let i = 0; i < milestones.length; i++) {
    const m = milestones[i]!;
    if (monthsOpen >= m.fromMonth && monthsOpen <= m.month) return i;
  }
  if (monthsOpen < milestones[0]!.fromMonth) return 0;
  return milestones.length - 1;
}

/**
 * Traffic light vs age-matched Low / Expected / High bands.
 * Green: actual ≥ Expected · Yellow: Low ≤ actual < Expected · Red: actual < Low.
 */
export function projectionTrafficStatus(
  actualMonthlyZAR: number | null | undefined,
  projectedLowZAR: number | null | undefined,
  projectedExpectedZAR: number | null | undefined,
): ProjectionTrafficStatus {
  if (
    actualMonthlyZAR == null ||
    !Number.isFinite(actualMonthlyZAR) ||
    actualMonthlyZAR <= 0 ||
    projectedLowZAR == null ||
    projectedExpectedZAR == null ||
    !Number.isFinite(projectedLowZAR) ||
    !Number.isFinite(projectedExpectedZAR)
  ) {
    return 'neutral';
  }
  if (actualMonthlyZAR >= projectedExpectedZAR) return 'green';
  if (actualMonthlyZAR >= projectedLowZAR) return 'yellow';
  return 'red';
}

export function buildPeriodProjectionStatus(options: {
  openingDate?: string | null;
  actualMonthlyZAR?: number | null;
  milestones: TurnoverMilestone[];
  asOf?: Date;
}): PeriodProjectionStatus {
  const openingDate = options.openingDate?.trim().slice(0, 10) || null;
  const monthsOpen = monthsOpenSince(openingDate, options.asOf);
  if (monthsOpen == null || options.milestones.length === 0) {
    return {
      monthsOpen,
      openingDate,
      currentMilestoneIndex: null,
      currentMilestone: null,
      projectedExpectedZAR: null,
      projectedLowZAR: null,
      projectedHighZAR: null,
      status: 'neutral',
    };
  }

  const currentMilestoneIndex = milestoneIndexForMonthsOpen(
    monthsOpen,
    options.milestones,
  );
  const currentMilestone =
    currentMilestoneIndex >= 0
      ? options.milestones[currentMilestoneIndex] ?? null
      : null;
  const projectedLowZAR = currentMilestone?.lowMonthlyZAR ?? null;
  const projectedExpectedZAR = currentMilestone?.midMonthlyZAR ?? null;
  const projectedHighZAR = currentMilestone?.highMonthlyZAR ?? null;

  return {
    monthsOpen,
    openingDate,
    currentMilestoneIndex: currentMilestoneIndex >= 0 ? currentMilestoneIndex : null,
    currentMilestone,
    projectedExpectedZAR,
    projectedLowZAR,
    projectedHighZAR,
    status: projectionTrafficStatus(
      options.actualMonthlyZAR,
      projectedLowZAR,
      projectedExpectedZAR,
    ),
  };
}

function zoneOpeningDate(zone: SiteOpportunityZone): string | null {
  if (zone.kind !== 'catchment') return null;
  const raw = zone.openingDate;
  if (typeof raw !== 'string' || !raw.trim()) return null;
  return raw.trim().slice(0, 10);
}

export function buildTurnoverSimulation(
  zone: SiteOpportunityZone,
  options?: {
    actualRevenueZAR?: number | null;
    actualRevenueMonthLabel?: string | null;
    repTargetMonthlyZAR?: number;
    openingDate?: string | null;
    asOf?: Date;
  },
): TurnoverSimulation {
  const { potentialLowZAR, potentialHighZAR, captureTimeline } = zone;
  const actualMonthly = options?.actualRevenueZAR;
  const actualRevenueMonthLabel = options?.actualRevenueMonthLabel ?? null;
  const repTargetMonthlyZAR = options?.repTargetMonthlyZAR ?? 1_000_000;
  const hasActual =
    actualMonthly != null && Number.isFinite(actualMonthly) && actualMonthly > 0;

  const midMonthly = hasActual
    ? actualMonthly
    : potentialMidZAR(potentialLowZAR, potentialHighZAR);

  const lowMonthly = hasActual
    ? Math.min(actualMonthly, potentialLowZAR)
    : potentialLowZAR;
  const highMonthly = hasActual
    ? Math.max(actualMonthly, potentialHighZAR)
    : potentialHighZAR;
  const strongMonthly = strongMonthlyZAR(lowMonthly, highMonthly);

  const actualLabel = actualRevenueMonthLabel
    ? `Actual ERP (${actualRevenueMonthLabel})`
    : 'Actual ERP (latest month)';

  const scenarios: TurnoverScenario[] = [
    {
      key: 'conservative',
      label: hasActual ? 'Conservative (pool low)' : 'Conservative',
      monthlyZAR: lowMonthly,
      annualZAR: lowMonthly * 12,
    },
    {
      key: 'expected',
      label: hasActual ? actualLabel : 'Expected',
      monthlyZAR: midMonthly,
      annualZAR: midMonthly * 12,
    },
    {
      key: 'strong',
      label: 'Strong execution',
      monthlyZAR: strongMonthly,
      annualZAR: strongMonthly * 12,
    },
    {
      key: 'marketLeader',
      label: hasActual ? 'Pool high potential' : 'Market leader',
      monthlyZAR: highMonthly,
      annualZAR: highMonthly * 12,
    },
  ];

  const milestones: TurnoverMilestone[] = MILESTONE_MONTHS.map(
    ({ label, month, fromMonth }) => {
      const point = timelinePointAtMonth(captureTimeline, month);
      return {
        label,
        month,
        fromMonth,
        lowMonthlyZAR: point?.revenueLowZAR ?? 0,
        midMonthlyZAR: point?.revenueMidZAR ?? 0,
        highMonthlyZAR: point?.revenueHighZAR ?? 0,
      };
    },
  );

  const maturePoint =
    timelinePointAtMonth(captureTimeline, 24) ??
    captureTimeline[captureTimeline.length - 1];
  const simulatedMonthlyZAR =
    maturePoint?.revenueMidZAR ?? potentialMidZAR(potentialLowZAR, potentialHighZAR);
  const matureMidMonthlyZAR = simulatedMonthlyZAR;

  const actualMonthlyZAR = hasActual ? actualMonthly : null;
  const openingDate = options?.openingDate ?? zoneOpeningDate(zone);
  const periodStatus = buildPeriodProjectionStatus({
    openingDate,
    actualMonthlyZAR,
    milestones,
    asOf: options?.asOf,
  });

  const ageAdjustedExpected = periodStatus.projectedExpectedZAR;
  const varianceBaseline =
    ageAdjustedExpected != null && ageAdjustedExpected > 0
      ? ageAdjustedExpected
      : simulatedMonthlyZAR;

  const varianceZAR =
    hasActual && actualMonthly != null ? actualMonthly - varianceBaseline : null;
  const variancePct =
    hasActual && actualMonthly != null && varianceBaseline > 0
      ? (actualMonthly / varianceBaseline - 1) * 100
      : null;

  const repsRequired =
    repTargetMonthlyZAR > 0
      ? Math.ceil(simulatedMonthlyZAR / repTargetMonthlyZAR)
      : null;

  const productMix: ProductMixLine[] = PRODUCT_MIX_PCT.map(({ category, pct }) => ({
    category,
    pct,
    monthlyZAR: matureMidMonthlyZAR * (pct / 100),
  }));

  const month12Point = timelinePointAtMonth(captureTimeline, 12);
  const listSubtitleMonthlyZAR = month12Point?.revenueMidZAR ?? midMonthly;

  return {
    scenarios,
    milestones,
    productMix,
    matureMidMonthlyZAR,
    matureMidAnnualZAR: matureMidMonthlyZAR * 12,
    listSubtitleMonthlyZAR,
    simulatedMonthlyZAR,
    actualMonthlyZAR,
    actualRevenueMonthLabel,
    varianceZAR,
    variancePct,
    repsRequired,
    repTargetMonthlyZAR,
    periodStatus,
  };
}

const TRAFFIC_TEXT_CLASS: Record<ProjectionTrafficStatus, string> = {
  green: 'text-green-600 font-semibold',
  yellow: 'text-amber-600 font-semibold',
  red: 'text-red-600 font-semibold',
  neutral: 'text-foreground',
};

/** Branch list / popup text colored by age-matched projection traffic light. */
export function branchSimulationTextClass(
  simulation: Pick<TurnoverSimulation, 'periodStatus' | 'actualMonthlyZAR' | 'simulatedMonthlyZAR'>,
): string {
  if (simulation.periodStatus?.status && simulation.periodStatus.status !== 'neutral') {
    return TRAFFIC_TEXT_CLASS[simulation.periodStatus.status];
  }
  const actual = simulation.actualMonthlyZAR;
  const hasActual = actual != null && Number.isFinite(actual) && actual > 0;
  if (!hasActual) return 'text-foreground';
  return simulation.simulatedMonthlyZAR > actual
    ? 'text-red-600 font-semibold'
    : 'text-green-600 font-semibold';
}

export function projectionTrafficDotClass(status: ProjectionTrafficStatus): string {
  switch (status) {
    case 'green':
      return 'bg-green-500';
    case 'yellow':
      return 'bg-amber-400';
    case 'red':
      return 'bg-red-500';
    case 'neutral':
      return 'bg-muted-foreground/40';
    default: {
      const _exhaustive: never = status;
      return _exhaustive;
    }
  }
}

/** Short label for period projected-vs-actual traffic light. */
export function projectionTrafficStatusLabel(status: ProjectionTrafficStatus): string {
  switch (status) {
    case 'green':
      return 'On target';
    case 'yellow':
      return 'Almost on target';
    case 'red':
      return 'Behind projection';
    case 'neutral':
      return 'No period match';
    default: {
      const _exhaustive: never = status;
      return _exhaustive;
    }
  }
}

export function projectionTrafficBadgeClass(status: ProjectionTrafficStatus): string {
  switch (status) {
    case 'green':
      return 'bg-green-500/15 text-green-800 dark:text-green-200';
    case 'yellow':
      return 'bg-amber-400/20 text-amber-900 dark:text-amber-100';
    case 'red':
      return 'bg-red-500/15 text-red-800 dark:text-red-200';
    case 'neutral':
      return 'bg-muted text-muted-foreground';
    default: {
      const _exhaustive: never = status;
      return _exhaustive;
    }
  }
}

/** Format ERP opening_date YYYY-MM-DD for UI (e.g. 7 Jul 2025). */
export function formatOpeningDateLabel(openingDate: string | null | undefined): string | null {
  if (!openingDate?.trim()) return null;
  const iso = openingDate.trim().slice(0, 10);
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return iso;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (!year || !month || !day) return iso;
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ] as const;
  const monthLabel = months[month - 1];
  if (!monthLabel) return iso;
  return `${day} ${monthLabel} ${year}`;
}

export function projectionTrafficRowClass(status: ProjectionTrafficStatus, isCurrent: boolean): string {
  if (!isCurrent) return '';
  switch (status) {
    case 'green':
      return 'bg-green-500/10 text-green-800 dark:text-green-200';
    case 'yellow':
      return 'bg-amber-400/15 text-amber-900 dark:text-amber-100';
    case 'red':
      return 'bg-red-500/10 text-red-800 dark:text-red-200';
    case 'neutral':
      return 'bg-muted/60';
    default: {
      const _exhaustive: never = status;
      return _exhaustive;
    }
  }
}
