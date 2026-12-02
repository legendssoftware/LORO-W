'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import {
  AlertTriangle,
  ChevronDown,
  Loader2,
  MapPin,
  RotateCcw,
  Save,
  Sparkles,
  Store,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { GroupedNumberInput } from '@/app/visualiser/components/grouped-number-input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import {
  useBranches,
  useClientsMapData,
  useSalesTeamComposition,
  useSessionSync,
  useTeamTargets,
  useUserPreferences,
} from '@/api/hooks';
import { useApiClient } from '@/api/hooks/use-api-client';
import { useTokenReady } from '@/api/hooks/use-token-ready';
import { geocodePlace } from '@/api/endpoints/geocode-place';
import { patchUserPreferences } from '@/api/endpoints/user';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useCompetitorsMapData } from '@/api/hooks/use-competitors-map-data';
import { useBulkUpdateCompetitorsMutation } from '@/api/hooks/use-competitors';
import { useStoresSales } from '@/api/hooks/use-stores-sales';
import {
  useVisualiserSimulation,
  type SimulationRegionFocus,
} from '@/app/visualiser/simulation-context';
import type { MapMarkerBase } from '@/api/types/map';
import { CompetitorsBreakdownChart } from '@/app/visualiser/components/competitors-breakdown-chart';
import { CompetitorsDetailModalButton } from '@/app/visualiser/components/competitors-detail-modal';
import { SimulationTrendChart } from '@/app/visualiser/components/simulation-trend-chart';
import { ZoneExplainAiButton } from '@/app/visualiser/components/zone-explain-ai-button';
import { StoreFormatSuggestionCard } from '@/app/visualiser/components/store-format-suggestion';
import { ExportSimulationButton } from '@/app/visualiser/components/export-simulation-button';
import { SimulationAreaInput } from '@/app/visualiser/components/simulation-area-input';
import {
  DEFAULT_SITE_OPPORTUNITY_SETTINGS,
  type BranchCatchmentOpportunity,
  type GreenfieldOpportunityZone,
  type HardwareBrandKey,
  type SiteOpportunityMode,
  type SiteOpportunitySettings,
  type SiteOpportunityZone,
  type TurnoverOverrideSettings,
} from '@/api/types/site-opportunity';
import { getSiteOpportunities } from '@/api/endpoints/reports-site-opportunities';
import {
  computeSiteOpportunities,
  dedupeNearbyGreenfield,
} from '@/lib/site-opportunity/compute/engine';
import {
  haversineMeters,
  markerToPoint,
} from '@/lib/site-opportunity/compute/geo';
import {
  SA_PROVINCES,
  parseCountryAllowlist,
} from '@/lib/utils/marker-geo-resolve';
import { buildOpportunityMarkers } from '@/lib/site-opportunity/build-opportunity-markers';
import { enrichCatchmentsWithDashboardRevenue } from '@/lib/site-opportunity/enrich-catchment-revenue';
import { applyTurnoverOverridesToZone } from '@/lib/site-opportunity/apply-turnover-overrides';
import {
  filterMarkersByArea,
  filterMarkersNearPoint,
  filterZonesNearPoint,
  getAreaSuggestions,
} from '@/lib/site-opportunity/map-marker-filters';
import {
  buildTurnoverSimulation,
  branchSimulationTextClass,
  formatOpeningDateLabel,
  projectionTrafficBadgeClass,
  projectionTrafficDotClass,
  projectionTrafficRowClass,
  projectionTrafficStatusLabel,
  type TurnoverSimulation,
} from '@/lib/site-opportunity/turnover-simulation';
import { cn } from '@/lib/utils';
import {
  branchGapToModelZAR,
  branchLabelForId,
  buildBranchRepRateRows,
  equalShareMonthlyZAR,
  filterTeamMembersByBranchLabel,
  workforceHeadcountFromComposition,
  type BranchRepRateRow,
  type WorkforceHeadcount,
} from '@/lib/site-opportunity/branch-rep-rates';
import { formatZarShort } from '@/lib/site-opportunity/format-potential';
import {
  formatStoreFormatSummary,
  isStoreSizeSuggestionEnabled,
  suggestBitDrywallStoreFormat,
} from '@/lib/site-opportunity/bitdrywall-store-formats';
import { matureShareByCompetition } from '@/lib/site-opportunity/compute/capture-phases';
import {
  HARDWARE_TURNOVER_ZAR,
  resolveHardwareBrand,
} from '@/lib/site-opportunity/compute/brands';
import { listCompetitorsInZone } from '@/lib/site-opportunity/zone-competitors';
import {
  resolveVisualiserPreferences,
  saveVisualiserPreferences,
  toVisualiserUserPreferencePayload,
} from '@/lib/visualiser-preferences';
import {
  currentMonthLabel,
  monthlyDateRange,
} from '@/lib/utils/sales-per-store-match';

const EDITABLE_BRANDS: HardwareBrandKey[] = [
  'BUCO',
  'CASHBUILD',
  'BUILD IT',
  'BUILDERS',
  'POWERBUILD',
  'EST',
  'BOXER BUILD',
  'FB MART',
  'SOLID CEILING',
  'OWA',
  'PELICAN',
  'CAPCO',
  'CDS',
  'SUPERTEC',
  'UBS',
];

const MODE_OPTIONS: { value: SiteOpportunityMode; label: string }[] = [
  { value: 'both', label: 'Both' },
  { value: 'catchment', label: 'Catchments' },
  { value: 'greenfield', label: 'Opportunities' },
];

function modeLabel(mode: SiteOpportunityMode): string {
  switch (mode) {
    case 'both':
      return 'Both';
    case 'catchment':
      return 'Catchments';
    case 'greenfield':
      return 'Opportunities';
    default: {
      const _exhaustive: never = mode;
      return _exhaustive;
    }
  }
}

function seedBrandTurnovers(
  overrides?: TurnoverOverrideSettings,
): Record<HardwareBrandKey, number> {
  const next = { ...HARDWARE_TURNOVER_ZAR };
  const brandOverrides = overrides?.brandTurnoverOverrides ?? {};
  for (const brand of EDITABLE_BRANDS) {
    const value = brandOverrides[brand];
    if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
      next[brand] = value;
    }
  }
  return next;
}

function formatVariancePct(pct: number | null | undefined): string {
  if (pct == null || !Number.isFinite(pct)) return '—';
  const sign = pct > 0 ? '+' : '';
  return `${sign}${pct.toFixed(0)}%`;
}

function isBroadAdminRegion(area: string): boolean {
  const trimmed = area.trim();
  if (!trimmed) return false;
  if (parseCountryAllowlist(trimmed)) return true;
  const lower = trimmed.toLowerCase();
  return SA_PROVINCES.some((province) => province.toLowerCase() === lower);
}

function buildRegionFocusFromCenterRadius(
  center: { lat: number; lng: number },
  radiusMeters: number,
  label: string,
): SimulationRegionFocus {
  const effectiveRadius = Math.max(1_000, radiusMeters);
  const dLat = effectiveRadius / 111_320;
  const cosLat = Math.cos((center.lat * Math.PI) / 180);
  const dLng = effectiveRadius / (111_320 * Math.max(0.2, cosLat));
  return {
    bounds: [
      [center.lng - dLng, center.lat - dLat],
      [center.lng + dLng, center.lat + dLat],
    ],
    center: [center.lng, center.lat],
    label,
    focusKey: `${label.toLowerCase()}-${Date.now()}`,
  };
}

function buildRegionFocusFromMarkers(
  markers: MapMarkerBase[],
  label: string,
): SimulationRegionFocus | null {
  const points = markers
    .map((m) => markerToPoint(m))
    .filter((p): p is { lat: number; lng: number } => p != null);
  if (points.length === 0) return null;

  const focusKey = `${label.toLowerCase()}-${Date.now()}`;
  if (points.length === 1) {
    return {
      center: [points[0]!.lng, points[0]!.lat],
      zoom: 12,
      label,
      focusKey,
    };
  }

  let minLng = Infinity;
  let maxLng = -Infinity;
  let minLat = Infinity;
  let maxLat = -Infinity;
  for (const p of points) {
    if (p.lng < minLng) minLng = p.lng;
    if (p.lng > maxLng) maxLng = p.lng;
    if (p.lat < minLat) minLat = p.lat;
    if (p.lat > maxLat) maxLat = p.lat;
  }

  if (Math.abs(maxLng - minLng) < 1e-4 && Math.abs(maxLat - minLat) < 1e-4) {
    return {
      center: [minLng, minLat],
      zoom: 12,
      label,
      focusKey,
    };
  }

  return {
    bounds: [
      [minLng, minLat],
      [maxLng, maxLat],
    ],
    label,
    focusKey,
  };
}

function rerankCatchments(
  zones: BranchCatchmentOpportunity[],
): BranchCatchmentOpportunity[] {
  return [...zones]
    .sort((a, b) => {
      const gapA = a.revenueGapZAR;
      const gapB = b.revenueGapZAR;
      if (gapA != null && gapB != null && gapA !== gapB) return gapB - gapA;
      if (gapA != null && gapB == null) return -1;
      if (gapA == null && gapB != null) return 1;
      return b.addressablePoolZAR - a.addressablePoolZAR;
    })
    .map((z, i) => ({ ...z, rank: i + 1 }));
}

function rerankGreenfield(
  zones: GreenfieldOpportunityZone[],
): GreenfieldOpportunityZone[] {
  return [...zones]
    .sort((a, b) => {
      if (b.opportunityScore !== a.opportunityScore) {
        return b.opportunityScore - a.opportunityScore;
      }
      if (b.addressablePoolZAR !== a.addressablePoolZAR) {
        return b.addressablePoolZAR - a.addressablePoolZAR;
      }
      if (b.clientCount !== a.clientCount) return b.clientCount - a.clientCount;
      return (b.nearestBranchKm ?? 0) - (a.nearestBranchKm ?? 0);
    })
    .map((z, i) => ({ ...z, rank: i + 1 }));
}

/** Age-matched open date + traffic status — shown near top of catchment detail. */
function BranchOpenStatusCard({ detailSim }: { detailSim: TurnoverSimulation }) {
  const { periodStatus } = detailSim;
  const openingLabel = formatOpeningDateLabel(periodStatus.openingDate);
  const status = periodStatus.status;
  const hasOpening =
    periodStatus.monthsOpen != null || periodStatus.openingDate != null;

  if (!hasOpening) {
    return (
      <p className="text-muted-foreground text-[10px]">
        Opening date not set on ERP — period traffic light unavailable.
      </p>
    );
  }

  return (
    <div
      className={cn(
        'rounded-md border px-2.5 py-2',
        status !== 'neutral'
          ? projectionTrafficBadgeClass(status)
          : 'bg-muted/40',
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 space-y-0.5">
          <p className="text-[10px] font-medium uppercase tracking-wide opacity-80">
            Branch open
          </p>
          <p className="text-xs font-semibold leading-snug">
            {openingLabel ?? 'Date not set'}
            {periodStatus.monthsOpen != null
              ? ` · ${periodStatus.monthsOpen} mo open`
              : ''}
          </p>
          {periodStatus.currentMilestone ? (
            <p className="text-[10px] leading-snug opacity-90">
              Current period: {periodStatus.currentMilestone.label}
              {periodStatus.projectedExpectedZAR != null
                ? ` · expected ${formatZarShort(periodStatus.projectedExpectedZAR)}/mo`
                : ''}
            </p>
          ) : null}
        </div>
        <span className="bg-background/50 inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold">
          <span
            className={cn(
              'size-2 shrink-0 rounded-sm',
              projectionTrafficDotClass(status),
            )}
            aria-hidden
          />
          {projectionTrafficStatusLabel(status)}
        </span>
      </div>
      {status !== 'neutral' && detailSim.actualMonthlyZAR != null ? (
        <p className="mt-1.5 text-[10px] leading-snug opacity-90">
          Actual {formatZarShort(detailSim.actualMonthlyZAR)}/mo vs period band{' '}
          {periodStatus.projectedLowZAR != null &&
          periodStatus.projectedHighZAR != null
            ? `${formatZarShort(periodStatus.projectedLowZAR)} – ${formatZarShort(periodStatus.projectedHighZAR)}`
            : '—'}
        </p>
      ) : null}
    </div>
  );
}

function PeriodProjectedActualTable({
  detailSim,
}: {
  detailSim: TurnoverSimulation;
}) {
  const { periodStatus } = detailSim;
  const status = periodStatus.status;

  return (
    <div>
      <p className="mb-1 text-xs font-medium">Period · projected vs actual</p>
      <div className="text-muted-foreground space-y-0.5 text-[10px]">
        <div className="text-muted-foreground/80 grid grid-cols-[minmax(0,1.1fr)_minmax(0,1.2fr)_minmax(0,0.9fr)_12px] gap-1 border-b border-dashed pb-0.5 font-medium">
          <span>Period</span>
          <span>Projected</span>
          <span>Actual</span>
          <span className="sr-only">Status</span>
        </div>
        <ul>
          {detailSim.milestones.map((m, index) => {
            const isCurrent = periodStatus.currentMilestoneIndex === index;
            const rowStatus = isCurrent ? status : 'neutral';
            const showActual =
              isCurrent && detailSim.actualMonthlyZAR != null;
            return (
              <li
                key={m.label}
                className={cn(
                  'grid grid-cols-[minmax(0,1.1fr)_minmax(0,1.2fr)_minmax(0,0.9fr)_12px] items-center gap-1 border-b border-dashed py-0.5 last:border-0',
                  projectionTrafficRowClass(rowStatus, isCurrent),
                )}
              >
                <span className="truncate">{m.label}</span>
                <span className="truncate">
                  {formatZarShort(m.lowMonthlyZAR)} –{' '}
                  {formatZarShort(m.highMonthlyZAR)}
                </span>
                <span className="truncate">
                  {showActual
                    ? formatZarShort(detailSim.actualMonthlyZAR!)
                    : isCurrent
                      ? '—'
                      : ''}
                </span>
                <span
                  className={cn(
                    'inline-block size-2.5 shrink-0 rounded-sm',
                    isCurrent
                      ? projectionTrafficDotClass(rowStatus)
                      : 'bg-transparent',
                  )}
                  title={
                    isCurrent
                      ? projectionTrafficStatusLabel(rowStatus)
                      : undefined
                  }
                  aria-label={
                    isCurrent ? `Projection status: ${rowStatus}` : undefined
                  }
                />
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

function ZoneDetailBody({
  zone,
  detailSim,
  captureLowPctDisplay,
  captureHighPctDisplay,
  showStoreSizeSuggestion,
  competitorsByBrand,
  workforce,
  workforceLoading,
  workforceError,
  repRows,
  repsLoading,
  repsError,
}: {
  zone: SiteOpportunityZone;
  detailSim: TurnoverSimulation;
  captureLowPctDisplay: number;
  captureHighPctDisplay: number;
  showStoreSizeSuggestion: boolean;
  competitorsByBrand: Map<
    HardwareBrandKey,
    ReturnType<typeof listCompetitorsInZone>
  >;
  workforce: WorkforceHeadcount | null;
  workforceLoading: boolean;
  workforceError: boolean;
  repRows: BranchRepRateRow[];
  repsLoading: boolean;
  repsError: boolean;
}) {
  const monthLabel = detailSim.actualRevenueMonthLabel ?? currentMonthLabel();
  const zoneTitle =
    zone.kind === 'catchment' ? zone.branchName : zone.label;
  const isCatchment = zone.kind === 'catchment';
  const catchmentZone = isCatchment ? zone : null;
  const marketHighUncapped =
    zone.addressablePoolZAR * (captureHighPctDisplay / 100);
  const isCapacityCapped =
    catchmentZone?.capacityCeilingZAR != null &&
    zone.potentialHighZAR < marketHighUncapped - 0.01;
  const branchGap = branchGapToModelZAR(
    detailSim.simulatedMonthlyZAR,
    detailSim.actualMonthlyZAR,
  );
  const repCountForShare =
    repRows.length > 0
      ? repRows.length
      : Math.max(1, workforce?.total ?? 1);
  const equalShare = equalShareMonthlyZAR(
    detailSim.simulatedMonthlyZAR,
    repCountForShare,
  );
  const storeFormatSuggestion = showStoreSizeSuggestion
    ? suggestBitDrywallStoreFormat(detailSim.simulatedMonthlyZAR)
    : null;
  const explainPayload = {
    kind: (zone.kind === 'catchment' ? 'catchment' : 'greenfield') as
      | 'catchment'
      | 'greenfield',
    title: zoneTitle,
    rank: zone.rank,
    radiusKm: zone.radiusMeters / 1000,
    competitorCount: zone.competitorCount,
    clientCount: zone.clientCount,
    addressablePoolZAR: zone.addressablePoolZAR,
    potentialLowZAR: zone.potentialLowZAR,
    potentialHighZAR: zone.potentialHighZAR,
    simulatedMonthlyZAR: detailSim.simulatedMonthlyZAR,
    actualMonthlyZAR: detailSim.actualMonthlyZAR ?? null,
    actualMonthLabel: monthLabel,
    competitionLabel: matureShareByCompetition(zone.competitorCount).label,
    competitorNames: [...competitorsByBrand.values()]
      .flat()
      .map((s) => s.name)
      .slice(0, 12),
    monthsToMature: zone.monthsToTargetMid ?? null,
    openingDate: detailSim.periodStatus.openingDate,
    monthsOpen: detailSim.periodStatus.monthsOpen,
    periodLabel: detailSim.periodStatus.currentMilestone?.label ?? null,
    periodStatus: detailSim.periodStatus.status,
    periodExpectedZAR: detailSim.periodStatus.projectedExpectedZAR,
  };

  return (
    <div className="space-y-3 border-t px-2.5 py-2.5">
      <p className="text-muted-foreground text-[10px]">
        Radius {(zone.radiusMeters / 1000).toFixed(0)} km ·{' '}
        {zone.competitorCount} competitors · {zone.clientCount} clients
        {zone.monthsToTargetMid != null
          ? ` · ~${zone.monthsToTargetMid} mo to mature`
          : ''}
      </p>

      <div className="grid grid-cols-2 gap-1.5 text-[10px]">
        <div className="bg-muted/40 rounded p-1.5">
          <p className="text-muted-foreground">Addressable pool</p>
          <p className="text-xs font-semibold">
            {formatZarShort(zone.addressablePoolZAR)}
          </p>
        </div>
        <div className="bg-muted/40 rounded p-1.5">
          <p className="text-muted-foreground">
            Potential ({captureLowPctDisplay}–{captureHighPctDisplay}%)
          </p>
          <p className="text-xs font-semibold">
            {formatZarShort(zone.potentialLowZAR)} –{' '}
            {formatZarShort(zone.potentialHighZAR)}
          </p>
        </div>
        <div className="bg-muted/40 rounded p-1.5">
          <p className="text-muted-foreground">Mature mid (model)</p>
          <p className="text-xs font-semibold">
            {formatZarShort(detailSim.simulatedMonthlyZAR)}
          </p>
        </div>
        <div className="bg-muted/40 rounded p-1.5">
          <p className="text-muted-foreground">ERP actual ({monthLabel})</p>
          <p className="text-xs font-semibold">
            {detailSim.actualMonthlyZAR != null
              ? formatZarShort(detailSim.actualMonthlyZAR)
              : '—'}
          </p>
        </div>
      </div>

      {isCatchment ? <BranchOpenStatusCard detailSim={detailSim} /> : null}

      <div>
        <p className="mb-1 text-xs font-medium">Monthly turnover trend</p>
        <SimulationTrendChart timeline={zone.captureTimeline} />
      </div>

      <PeriodProjectedActualTable detailSim={detailSim} />

      {isCatchment ? (
        <>
          <div className="grid grid-cols-2 gap-1.5 text-[10px]">
            <div className="bg-muted/40 rounded p-1.5">
              <p className="text-muted-foreground">Floor size</p>
              <p className="text-xs font-semibold">
                {catchmentZone?.floorSizeSqm != null
                  ? `${catchmentZone.floorSizeSqm.toLocaleString()} sqm`
                  : 'Not set'}
              </p>
            </div>
            <div className="bg-muted/40 rounded p-1.5">
              <p className="text-muted-foreground">Capacity ceiling</p>
              <p className="text-xs font-semibold">
                {catchmentZone?.capacityCeilingZAR != null
                  ? `${formatZarShort(catchmentZone.capacityCeilingZAR)}/mo`
                  : '—'}
              </p>
            </div>
            {isCapacityCapped ? (
              <div className="bg-amber-500/10 col-span-2 rounded p-1.5 text-[10px] text-amber-800 dark:text-amber-200">
                Potential capped by floor size (market pool would allow{' '}
                {formatZarShort(marketHighUncapped)}/mo at{' '}
                {captureHighPctDisplay}% capture).
              </div>
            ) : null}
          </div>
          {storeFormatSuggestion ? (
            <StoreFormatSuggestionCard
              suggestion={storeFormatSuggestion}
              recordedFloorSqm={catchmentZone?.floorSizeSqm ?? null}
            />
          ) : null}

          <div className="grid grid-cols-2 gap-1.5 text-[10px]">
            <div className="bg-muted/40 rounded p-1.5">
              <p className="text-muted-foreground">Needed to match model</p>
              <p className="text-xs font-semibold">
                {formatZarShort(detailSim.simulatedMonthlyZAR)}/mo
              </p>
            </div>
            <div className="bg-muted/40 rounded p-1.5">
              <p className="text-muted-foreground">Gap vs actual</p>
              <p className="text-xs font-semibold">
                {branchGap != null ? formatZarShort(branchGap) : '—'}
              </p>
            </div>
            <div className="bg-muted/40 rounded p-1.5">
              <p className="text-muted-foreground">
                {detailSim.periodStatus.projectedExpectedZAR != null
                  ? 'Variance vs period'
                  : 'Variance vs model'}
              </p>
              <p
                className={cn(
                  'text-xs font-semibold',
                  detailSim.variancePct != null &&
                    detailSim.variancePct < 0 &&
                    'text-red-600',
                  detailSim.variancePct != null &&
                    detailSim.variancePct >= 0 &&
                    'text-green-600',
                )}
              >
                {detailSim.varianceZAR != null
                  ? `${formatZarShort(detailSim.varianceZAR)} (${formatVariancePct(detailSim.variancePct)})`
                  : '—'}
              </p>
            </div>
            <div className="bg-muted/40 rounded p-1.5">
              <p className="text-muted-foreground">
                Reps needed
                {detailSim.repTargetMonthlyZAR != null
                  ? ` @ ${formatZarShort(detailSim.repTargetMonthlyZAR)}/mo`
                  : ''}
              </p>
              <p className="text-xs font-semibold">
                {detailSim.repsRequired != null
                  ? String(detailSim.repsRequired)
                  : '—'}
              </p>
            </div>
            <div className="bg-muted/40 col-span-2 rounded p-1.5">
              <p className="text-muted-foreground">
                Equal share per rep (to match model)
              </p>
              <p className="text-xs font-semibold">
                {formatZarShort(equalShare)}/mo
              </p>
            </div>
          </div>

          <div>
            <p className="mb-1 text-xs font-medium">Sales team</p>
            {workforceLoading ? (
              <p className="text-muted-foreground text-[10px]">
                Loading staff counts…
              </p>
            ) : workforceError ? (
              <p className="text-muted-foreground text-[10px]">
                Staff counts unavailable
              </p>
            ) : workforce ? (
              <p className="text-[11px] leading-snug">
                Internal {workforce.internal} · External {workforce.external} ·
                Total {workforce.total}
              </p>
            ) : (
              <p className="text-muted-foreground text-[10px]">No staff data</p>
            )}
          </div>

          <div>
            <p className="mb-1 text-xs font-medium">Sales reps ({monthLabel})</p>
            {repsLoading ? (
              <p className="text-muted-foreground text-[10px]">
                Loading rep sales…
              </p>
            ) : repsError ? (
              <p className="text-muted-foreground text-[10px]">
                Rep sales unavailable
              </p>
            ) : repRows.length === 0 ? (
              <p className="text-muted-foreground text-[10px]">
                No sales reps matched for this branch
              </p>
            ) : (
              <ul className="max-h-36 space-y-1.5 overflow-y-auto">
                {repRows.map((row) => (
                  <li
                    key={row.userId ?? row.fullName}
                    className="border-border/60 border-b border-dashed pb-1.5 text-[11px] last:border-0"
                  >
                    <p className="font-medium leading-snug">{row.fullName}</p>
                    <div className="text-muted-foreground mt-0.5 grid grid-cols-2 gap-x-2 gap-y-0.5 text-[10px]">
                      <span>
                        Person{' '}
                        <span className="text-foreground font-medium">
                          {formatZarShort(row.personMonthSalesZAR)}
                        </span>
                      </span>
                      <span>
                        Branch{' '}
                        <span className="text-foreground font-medium">
                          {row.branchMonthSalesZAR != null
                            ? formatZarShort(row.branchMonthSalesZAR)
                            : '—'}
                        </span>
                      </span>
                      <span>
                        Needed{' '}
                        <span className="text-foreground font-medium">
                          {formatZarShort(row.equalShareZAR)}/mo
                        </span>
                      </span>
                      <span>
                        Remaining{' '}
                        <span className="text-foreground font-medium">
                          {formatZarShort(row.remainingToShareZAR)}
                        </span>
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      ) : storeFormatSuggestion ? (
        <StoreFormatSuggestionCard suggestion={storeFormatSuggestion} />
      ) : null}

      <div>
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <p className="text-xs font-medium">Competitors in radius</p>
          {competitorsByBrand.size > 0 ? (
            <CompetitorsDetailModalButton
              title={zoneTitle}
              competitorsByBrand={competitorsByBrand}
              explainPayload={explainPayload}
            />
          ) : null}
        </div>
        {competitorsByBrand.size === 0 ? (
          <p className="text-muted-foreground text-[11px]">
            No geocoded competitors in this bubble.
          </p>
        ) : (
          <>
            <CompetitorsBreakdownChart
              competitorsByBrand={competitorsByBrand}
              compact
            />
            <div className="mt-2 max-h-28 space-y-2 overflow-y-auto">
              {[...competitorsByBrand.entries()].map(([brand, stores]) => (
                <div key={brand}>
                  <p className="text-muted-foreground text-[10px] font-medium">
                    {brand} ({stores.length})
                  </p>
                  <ul className="mt-0.5 space-y-1">
                    {stores.slice(0, 3).map((store) => (
                      <li
                        key={String(store.id)}
                        className="border-border/60 border-b border-dashed pb-1 text-[11px] last:border-0"
                      >
                        <p className="font-medium leading-snug">{store.name}</p>
                        {store.address ? (
                          <p className="text-muted-foreground line-clamp-1 leading-snug">
                            {store.address}
                          </p>
                        ) : (
                          <p className="text-muted-foreground italic">
                            No address on record
                          </p>
                        )}
                      </li>
                    ))}
                    {stores.length > 3 ? (
                      <li className="text-muted-foreground text-[10px]">
                        +{stores.length - 3} more — view in detail
                      </li>
                    ) : null}
                  </ul>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      <ZoneExplainAiButton payload={explainPayload} />
    </div>
  );
}

function ZoneAccordionRow({
  zone,
  selected,
  onOpenChange,
  detailContent,
  showStoreSizeSuggestion,
}: {
  zone: SiteOpportunityZone;
  selected: boolean;
  onOpenChange: (open: boolean) => void;
  detailContent: ReactNode;
  showStoreSizeSuggestion: boolean;
}) {
  const sim = buildTurnoverSimulation(zone, {
    actualRevenueZAR: zone.kind === 'catchment' ? zone.actualRevenueZAR : null,
    actualRevenueMonthLabel: currentMonthLabel(),
  });
  const title = zone.kind === 'catchment' ? zone.branchName : zone.label;
  const intensity = matureShareByCompetition(zone.competitorCount);
  const storeFormatSummary =
    showStoreSizeSuggestion && zone.kind === 'greenfield'
      ? formatStoreFormatSummary(
          suggestBitDrywallStoreFormat(sim.simulatedMonthlyZAR),
        )
      : null;
  const openingLabel = formatOpeningDateLabel(sim.periodStatus.openingDate);
  const periodBits =
    zone.kind === 'catchment'
      ? [
          openingLabel
            ? `Open ${openingLabel}`
            : sim.periodStatus.monthsOpen != null
              ? `Open ${sim.periodStatus.monthsOpen} mo`
              : null,
          sim.periodStatus.monthsOpen != null && openingLabel
            ? `${sim.periodStatus.monthsOpen} mo`
            : null,
          sim.periodStatus.status !== 'neutral'
            ? projectionTrafficStatusLabel(sim.periodStatus.status)
            : null,
        ]
          .filter(Boolean)
          .join(' · ')
      : '';

  return (
    <Collapsible
      open={selected}
      onOpenChange={onOpenChange}
      className={cn(
        'rounded-md border transition-colors',
        selected
          ? 'border-teal-700/40 bg-teal-50/80 dark:bg-teal-950/30'
          : 'border-border hover:bg-muted/40',
      )}
    >
      <CollapsibleTrigger asChild>
        <button type="button" className="w-full px-2.5 py-2 text-left">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className={`truncate text-xs ${branchSimulationTextClass(sim)}`}>
                #{zone.rank} {title}
              </p>
              <p className="text-muted-foreground mt-0.5 text-[10px] leading-snug">
                {zone.competitorCount} hardwares · pool{' '}
                {formatZarShort(zone.addressablePoolZAR)}/mo · {intensity.label}
                {storeFormatSummary ? ` · ${storeFormatSummary}` : ''}
              </p>
              {periodBits ? (
                <p
                  className={cn(
                    'mt-0.5 flex items-center gap-1 text-[10px] leading-snug',
                    sim.periodStatus.status !== 'neutral'
                      ? branchSimulationTextClass(sim)
                      : 'text-muted-foreground',
                  )}
                >
                  {sim.periodStatus.status !== 'neutral' ? (
                    <span
                      className={cn(
                        'inline-block size-1.5 shrink-0 rounded-sm',
                        projectionTrafficDotClass(sim.periodStatus.status),
                      )}
                      aria-hidden
                    />
                  ) : null}
                  {periodBits}
                </p>
              ) : null}
            </div>
            <div className="flex shrink-0 items-start gap-1">
              <div className="text-right text-[10px]">
                <p className="font-medium">
                  {formatZarShort(sim.simulatedMonthlyZAR)}
                </p>
                <p className="text-muted-foreground">
                  {sim.actualMonthlyZAR != null
                    ? `ERP ${formatZarShort(sim.actualMonthlyZAR)}`
                    : 'Simulated'}
                </p>
              </div>
              <ChevronDown
                className={cn(
                  'text-muted-foreground mt-0.5 size-3.5 shrink-0 transition-transform',
                  selected && 'rotate-180',
                )}
              />
            </div>
          </div>
        </button>
      </CollapsibleTrigger>
      <CollapsibleContent>{selected ? detailContent : null}</CollapsibleContent>
    </Collapsible>
  );
}

/**
 * Simulation settings dialog. Results render in a sidebar on the map.
 */
export function SimulationSidePanel() {
  const { t } = useTranslation('screens');
  const {
    panelOpen,
    closePanel,
    openPanel,
    result,
    isActive,
    selectedZoneId,
    selectZone,
    focusRegion,
    setSimulationResult,
    clearSimulation,
    erpMatchedStores,
    erpError,
    selectedZone,
    runMarkers,
    runFilters,
  } = useVisualiserSimulation();

  const { isTokenReady } = useTokenReady();
  const { backendUserData } = useSessionSync();
  const client = useApiClient();
  const queryClient = useQueryClient();
  const userRef =
    backendUserData?.uid?.toString() ?? backendUserData?.clerkUserId ?? null;

  const { data: prefsData, isFetched: prefsFetched } = useUserPreferences(
    userRef,
    { enabled: !!userRef && isTokenReady },
  );

  const savePrefsMutation = useMutation({
    mutationFn: (body: Record<string, unknown>) => {
      if (!userRef) throw new Error('User not loaded');
      return patchUserPreferences(client, userRef, body);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user', 'preferences'] });
    },
  });
  const bulkUpdateCompetitors = useBulkUpdateCompetitorsMutation({
    silentSuccess: true,
  });

  const [isRunning, setIsRunning] = useState(false);
  const [settings, setSettings] = useState<SiteOpportunitySettings>(
    DEFAULT_SITE_OPPORTUNITY_SETTINGS,
  );
  const [brandTurnovers, setBrandTurnovers] = useState(() =>
    seedBrandTurnovers(),
  );
  const dirtyBrandsRef = useRef<Set<HardwareBrandKey>>(new Set());
  const lastFocusedAreaRef = useRef<string>('');
  const [mode, setMode] = useState<SiteOpportunityMode>('both');
  const [selectedArea, setSelectedArea] = useState('');

  const simulationDataEnabled = panelOpen || isActive;
  const branchesQuery = useBranches({ enabled: simulationDataEnabled });
  const competitorsQuery = useCompetitorsMapData({
    enabled: simulationDataEnabled,
  });
  const clientsQuery = useClientsMapData({ enabled: simulationDataEnabled });
  const storesSalesQuery = useStoresSales(undefined, {
    enabled: simulationDataEnabled,
  });

  const allMarkersForFilters = useMemo(
    () =>
      buildOpportunityMarkers({
        branches: branchesQuery.data ?? [],
        competitors: competitorsQuery.data ?? [],
        clients: clientsQuery.data ?? [],
      }),
    [branchesQuery.data, competitorsQuery.data, clientsQuery.data],
  );

  const areaSuggestions = useMemo(
    () => getAreaSuggestions(allMarkersForFilters),
    [allMarkersForFilters],
  );

  const selectedCatchmentBranchId = useMemo(() => {
    if (!selectedZone || selectedZone.kind !== 'catchment') return null;
    const uid = Number(selectedZone.branchId);
    return Number.isFinite(uid) ? uid : null;
  }, [selectedZone]);

  const teamCompositionEnabled =
    isActive && selectedCatchmentBranchId != null;
  const teamCompositionQuery = useSalesTeamComposition({
    enabled: teamCompositionEnabled,
    ...(selectedCatchmentBranchId != null
      ? { branchId: selectedCatchmentBranchId }
      : {}),
  });
  const teamTargetsQuery = useTeamTargets({
    enabled: isActive && selectedCatchmentBranchId != null,
  });

  useEffect(() => {
    if (!panelOpen) return;
    // Wait for server prefs when we have a user so we don't flash localStorage then overwrite
    if (userRef && isTokenReady && !prefsFetched) return;
    const prefs = resolveVisualiserPreferences(
      prefsData?.preferences?.visualiser,
    );
    setSettings({
      ...DEFAULT_SITE_OPPORTUNITY_SETTINGS,
      ...prefs.opportunitySettings,
    });
    setBrandTurnovers(seedBrandTurnovers(prefs.turnoverOverrides));
    dirtyBrandsRef.current = new Set();
    lastFocusedAreaRef.current = '';
    setMode(prefs.opportunityMode);
    const cityPref = prefs.selectedCity?.trim() ?? '';
    const provincePref = prefs.selectedProvince?.trim() ?? '';
    const legacyProvince =
      provincePref &&
      provincePref.toLowerCase() !== 'all' &&
      provincePref.toLowerCase() !== 'all provinces'
        ? provincePref
        : '';
    setSelectedArea(cityPref || legacyProvince);
  }, [
    panelOpen,
    userRef,
    isTokenReady,
    prefsFetched,
    prefsData?.preferences?.visualiser,
  ]);

  const focusMapOnArea = useCallback(
    async (
      areaRaw: string,
      options?: { allowGeocode?: boolean; force?: boolean },
    ) => {
      const trimmed = areaRaw.trim();
      if (!trimmed) return;
      const key = trimmed.toLowerCase();
      if (!options?.force && lastFocusedAreaRef.current === key) return;

      const matched = filterMarkersByArea(allMarkersForFilters, trimmed);
      if (matched.length > 0) {
        const target = buildRegionFocusFromMarkers(matched, trimmed);
        if (target) {
          lastFocusedAreaRef.current = key;
          focusRegion(target);
        }
        return;
      }

      if (!options?.allowGeocode) return;

      try {
        const place = await geocodePlace(client, trimmed);
        lastFocusedAreaRef.current = key;
        focusRegion({
          center: [place.longitude, place.latitude],
          zoom: 10,
          label: place.formattedAddress || trimmed,
          focusKey: `${key}-${Date.now()}`,
        });
      } catch {
        // Non-blocking preview focus — handleRunSimulation surfaces invalid area errors
      }
    },
    [allMarkersForFilters, client, focusRegion],
  );

  useEffect(() => {
    if (!panelOpen) return;
    const trimmed = selectedArea.trim();
    if (trimmed.length < 3) return;
    const timer = setTimeout(() => {
      void focusMapOnArea(trimmed, { allowGeocode: false });
    }, 450);
    return () => clearTimeout(timer);
  }, [panelOpen, selectedArea, focusMapOnArea]);

  const monthRange = monthlyDateRange();
  const monthLabel = currentMonthLabel();

  function buildCurrentTurnoverOverrides(): TurnoverOverrideSettings {
    return {
      brandTurnoverOverrides: Object.fromEntries(
        EDITABLE_BRANDS.map((brand) => [brand, brandTurnovers[brand]]),
      ) as Partial<Record<HardwareBrandKey, number>>,
    };
  }

  /**
   * Apply edited brand monthly turnover values to every store in each changed brand group.
   */
  async function syncBrandTurnoversToGroup(
    targetTurnovers: Record<HardwareBrandKey, number>,
    explicitBrands?: HardwareBrandKey[],
  ): Promise<{ updatedStores: number; brandCount: number }> {
    const brands =
      explicitBrands ?? Array.from(dirtyBrandsRef.current);
    if (brands.length === 0) return { updatedStores: 0, brandCount: 0 };

    const brandSet = new Set<HardwareBrandKey>(brands);
    const competitors = competitorsQuery.data ?? [];
    const updates: Array<{
      ref: number;
      data: { estimatedAnnualRevenue: number };
    }> = [];

    for (const competitor of competitors) {
      const brand = resolveHardwareBrand({
        name: competitor.name,
        accountName: competitor.accountName ?? undefined,
        LegalEntity: competitor.LegalEntity ?? undefined,
      });
      if (!brandSet.has(brand)) continue;
      const nextValue = Math.round(targetTurnovers[brand]);
      if (!Number.isFinite(nextValue) || nextValue <= 0) continue;
      if (
        competitor.estimatedAnnualRevenue != null &&
        Math.round(Number(competitor.estimatedAnnualRevenue)) === nextValue
      ) {
        continue;
      }
      updates.push({
        ref: competitor.id,
        data: { estimatedAnnualRevenue: nextValue },
      });
    }

    if (updates.length === 0) {
      for (const brand of brands) dirtyBrandsRef.current.delete(brand);
      return { updatedStores: 0, brandCount: brands.length };
    }

    const res = await bulkUpdateCompetitors.mutateAsync({ updates });
    for (const brand of brands) dirtyBrandsRef.current.delete(brand);
    const updatedStores =
      res.successCount ??
      res.results?.filter((r) => r.success).length ??
      updates.length;
    return { updatedStores, brandCount: brands.length };
  }

  function persistLocalAndBuildPayload() {
    const turnoverOverrides = buildCurrentTurnoverOverrides();
    const localPatch = {
      opportunitySettings: settings,
      opportunityMode: mode,
      turnoverOverrides,
      selectedCountry: '',
      selectedProvince: '',
      selectedCity: selectedArea.trim(),
    };
    saveVisualiserPreferences(localPatch);
    return toVisualiserUserPreferencePayload(localPatch);
  }

  async function handleSaveSettings() {
    if (!userRef) {
      toast.error('Sign in required to save settings');
      return;
    }
    const visualiser = persistLocalAndBuildPayload();
    try {
      await savePrefsMutation.mutateAsync({ visualiser });
      const { updatedStores } = await syncBrandTurnoversToGroup(brandTurnovers);
      toast.success(
        updatedStores > 0
          ? `Settings saved and applied to ${updatedStores} store${updatedStores === 1 ? '' : 's'}`
          : 'Simulation settings saved to your profile',
      );
    } catch {
      toast.error('Could not save settings to your profile');
    }
  }

  function resetDefaults() {
    const defaults = seedBrandTurnovers();
    const changedBrands = EDITABLE_BRANDS.filter(
      (brand) => Math.round(brandTurnovers[brand]) !== Math.round(defaults[brand]),
    );
    setSettings({ ...DEFAULT_SITE_OPPORTUNITY_SETTINGS });
    setBrandTurnovers(defaults);
    dirtyBrandsRef.current = new Set();
    setMode('both');
    setSelectedArea('');
    const visualiser = toVisualiserUserPreferencePayload({
      opportunitySettings: DEFAULT_SITE_OPPORTUNITY_SETTINGS,
      opportunityMode: 'both',
      turnoverOverrides: { brandTurnoverOverrides: {} },
      selectedCountry: '',
      selectedProvince: '',
      selectedCity: '',
    });
    saveVisualiserPreferences(visualiser);
    if (changedBrands.length > 0) {
      void syncBrandTurnoversToGroup(defaults, changedBrands).catch(() => {
        /* toast handled by mutation */
      });
    }
    if (userRef) {
      savePrefsMutation.mutate(
        { visualiser },
        {
          onSuccess: () => toast.success('Defaults restored and synced'),
          onError: () => toast.success('Defaults restored locally'),
        },
      );
    } else {
      toast.success('Defaults restored');
    }
  }

  const detailSim = useMemo(() => {
    if (!selectedZone) return null;
    return buildTurnoverSimulation(selectedZone, {
      actualRevenueZAR:
        selectedZone.kind === 'catchment'
          ? selectedZone.actualRevenueZAR
          : null,
      actualRevenueMonthLabel: monthLabel,
      repTargetMonthlyZAR: settings.repTargetMonthlyZAR,
    });
  }, [selectedZone, settings.repTargetMonthlyZAR, monthLabel]);

  const catchmentWorkforce = useMemo((): WorkforceHeadcount | null => {
    if (!teamCompositionQuery.data) return null;
    return workforceHeadcountFromComposition(
      teamCompositionQuery.data.byWorkforce,
      teamCompositionQuery.data.total,
    );
  }, [teamCompositionQuery.data]);

  const catchmentRepRows = useMemo((): BranchRepRateRow[] => {
    if (!selectedZone || selectedZone.kind !== 'catchment' || !detailSim) {
      return [];
    }
    const label =
      branchLabelForId(branchesQuery.data, selectedZone.branchId) ??
      selectedZone.branchName;
    const members = filterTeamMembersByBranchLabel(
      teamTargetsQuery.data?.data?.teamMembers,
      label,
    );
    return buildBranchRepRateRows({
      members,
      simulatedMonthlyZAR: detailSim.simulatedMonthlyZAR,
      actualMonthlyZAR: detailSim.actualMonthlyZAR,
      compositionTotal: catchmentWorkforce?.total,
    });
  }, [
    selectedZone,
    detailSim,
    branchesQuery.data,
    teamTargetsQuery.data?.data?.teamMembers,
    catchmentWorkforce?.total,
  ]);

  const competitorsInZone = useMemo(() => {
    if (!selectedZone || runMarkers.length === 0) return [];
    return listCompetitorsInZone(
      { lat: selectedZone.lat, lng: selectedZone.lng },
      selectedZone.radiusMeters,
      runMarkers,
    );
  }, [selectedZone, runMarkers]);

  const competitorsByBrand = useMemo(() => {
    const map = new Map<HardwareBrandKey, typeof competitorsInZone>();
    for (const store of competitorsInZone) {
      const list = map.get(store.brand) ?? [];
      list.push(store);
      map.set(store.brand, list);
    }
    return map;
  }, [competitorsInZone]);

  async function handleRunSimulation() {
    if (isRunning) return;
    setIsRunning(true);
    toast.loading('Building opportunity markers…', { id: 'map-simulate' });

    try {
      const branches = branchesQuery.data ?? [];
      const competitors = competitorsQuery.data ?? [];
      const clients = clientsQuery.data ?? [];

      if (branches.length === 0 && competitors.length === 0) {
        toast.error('Need geocoded branches or competitors on the map first.', {
          id: 'map-simulate',
        });
        return;
      }

      const turnoverOverrides = buildCurrentTurnoverOverrides();
      const area = selectedArea.trim();
      const visualiser = toVisualiserUserPreferencePayload({
        opportunitySettings: settings,
        opportunityMode: mode,
        turnoverOverrides,
        selectedCountry: '',
        selectedProvince: '',
        selectedCity: area,
      });
      saveVisualiserPreferences(visualiser);
      // Persist to profile in background when signed in (non-blocking)
      if (userRef) {
        void savePrefsMutation.mutateAsync({ visualiser }).catch(() => {
          /* local cache already saved */
        });
      }

      if (dirtyBrandsRef.current.size > 0) {
        toast.loading('Applying brand turnovers to store groups…', {
          id: 'map-simulate',
        });
        try {
          await syncBrandTurnoversToGroup(brandTurnovers);
        } catch {
          /* continue simulation with local overrides; mutation displays toast */
        }
      }

      toast.loading('Counting hardwares in catchments…', { id: 'map-simulate' });
      await new Promise((r) => setTimeout(r, 40));

      const markers = buildOpportunityMarkers({
        branches,
        competitors,
        clients,
      });

      let areaMatchedMarkers = markers;
      let areaLabel = 'Whole map';
      let geocodedPlace: Awaited<ReturnType<typeof geocodePlace>> | null = null;
      if (area) {
        if (isBroadAdminRegion(area)) {
          const matched = filterMarkersByArea(markers, area);
          if (matched.length === 0) {
            toast.error(`No geocoded stores found in “${area}”.`, {
              id: 'map-simulate',
            });
            return;
          }
          areaMatchedMarkers = matched;
          areaLabel = area;
        } else {
          toast.loading(`Looking up “${area}”…`, { id: 'map-simulate' });
          let place: Awaited<ReturnType<typeof geocodePlace>> | null = null;
          try {
            place = await geocodePlace(client, area);
          } catch {
            place = null;
          }

          if (place) {
            geocodedPlace = place;
            const areaRadiusKm = Math.max(1, settings.radiusMeters / 1000);
            const centerPoint = { lat: place.latitude, lng: place.longitude };
            const nearMarkers = filterMarkersNearPoint(
              markers,
              centerPoint,
              areaRadiusKm,
            );
            const maxTextDistanceM = Math.max(areaRadiusKm * 1.5, 15) * 1000;
            const nearbyTextMatched = filterMarkersByArea(markers, area).filter(
              (marker) => {
                const pt = markerToPoint(marker);
                if (!pt) return false;
                return haversineMeters(pt, centerPoint) <= maxTextDistanceM;
              },
            );
            const seen = new Set<string>();
            const merged: MapMarkerBase[] = [];
            for (const marker of [...nearMarkers, ...nearbyTextMatched]) {
              const key = `${marker.markerType ?? ''}:${String(marker.id)}`;
              if (seen.has(key)) continue;
              seen.add(key);
              merged.push(marker);
            }
            areaMatchedMarkers = merged;
            areaLabel = `${area} — within ${areaRadiusKm} km`;
            if (areaMatchedMarkers.length === 0) {
              focusRegion(
                buildRegionFocusFromCenterRadius(
                  centerPoint,
                  settings.radiusMeters,
                  place.formattedAddress || area,
                ),
              );
              toast.error(
                `No geocoded stores within ${areaRadiusKm} km of ${place.formattedAddress}.`,
                { id: 'map-simulate' },
              );
              return;
            }
          } else {
            const matched = filterMarkersByArea(markers, area);
            if (matched.length === 0) {
              toast.error(
                `Could not find “${area}”. Try a city, suburb, or region name.`,
                { id: 'map-simulate' },
              );
              return;
            }
            areaMatchedMarkers = matched;
            areaLabel = area;
          }
        }
      }

      if (markers.length === 0) {
        toast.error(
          'No geocoded sites on the map. Geocode map data, then run again.',
          { id: 'map-simulate' },
        );
        return;
      }

      let computed: Awaited<ReturnType<typeof getSiteOpportunities>>;
      if (area) {
        toast.loading(`Computing opportunity zones in ${areaLabel}…`, {
          id: 'map-simulate',
        });
        // Keep ALL competitors, clients, and branches in the computation pool so
        // catchments and opportunities in the typed area never lose nearby stores
        // across suburb/radius boundaries; scope only the resulting zones to the area.
        const areaBranchIds = new Set(
          areaMatchedMarkers
            .filter((m) => m.markerType === 'branch')
            .map((m) => String(m.id)),
        );
        const areaPoints = areaMatchedMarkers
          .map((m) => markerToPoint(m))
          .filter((pt): pt is { lat: number; lng: number } => pt != null);
        const zoneFilterRadiusM = Math.max(settings.radiusMeters * 1.5, 15_000);
        const geocodeCenter = geocodedPlace
          ? { lat: geocodedPlace.latitude, lng: geocodedPlace.longitude }
          : null;

        const scopeCatchments = (
          zones: BranchCatchmentOpportunity[],
        ): BranchCatchmentOpportunity[] => {
          if (geocodeCenter) {
            return zones.filter(
              (z) =>
                areaBranchIds.has(String(z.branchId)) ||
                haversineMeters({ lat: z.lat, lng: z.lng }, geocodeCenter) <=
                  zoneFilterRadiusM,
            );
          }
          return zones.filter((z) => areaBranchIds.has(String(z.branchId)));
        };

        const scopeGreenfield = (
          zones: GreenfieldOpportunityZone[],
        ): GreenfieldOpportunityZone[] => {
          const deduped = dedupeNearbyGreenfield(zones);
          const inArea = geocodeCenter
            ? filterZonesNearPoint(deduped, geocodeCenter, zoneFilterRadiusM)
            : deduped.filter((z) =>
                areaPoints.some(
                  (pt) =>
                    haversineMeters({ lat: z.lat, lng: z.lng }, pt) <=
                    z.radiusMeters,
                ),
              );
          return inArea.slice(0, settings.topN);
        };

        const fullSettings = { ...settings, topN: Number.MAX_SAFE_INTEGER };
        const localComputed = computeSiteOpportunities(markers, {
          mode,
          settings: fullSettings,
        });
        const scopedCatchments = scopeCatchments(localComputed.catchments);
        let scopedGreenfield = scopeGreenfield(localComputed.greenfield);

        if (
          mode !== 'catchment' &&
          scopedGreenfield.length === 0 &&
          areaMatchedMarkers.some((m) => m.markerType === 'competitor')
        ) {
          // An explicit typed area (e.g. Mahikeng) may already have a branch within
          // minBranchSeparationKm; relax separation so opportunity data still renders.
          const relaxedComputed = computeSiteOpportunities(markers, {
            mode: 'greenfield',
            settings: fullSettings,
            ignoreBranchSeparation: true,
          });
          scopedGreenfield = scopeGreenfield(relaxedComputed.greenfield);
        }

        computed = {
          ...localComputed,
          catchments: scopedCatchments,
          greenfield: scopedGreenfield,
        };
      } else {
        toast.loading('Loading opportunity zones from the server…', {
          id: 'map-simulate',
        });
        computed = await getSiteOpportunities(client, {
          mode,
          radiusMeters: settings.radiusMeters,
          topN: settings.topN,
          minBranchSeparationKm: settings.minBranchSeparationKm,
          captureLowPct: settings.captureLowPct,
          captureHighPct: settings.captureHighPct,
          startDate: monthRange.startDate,
          endDate: monthRange.endDate,
        });
      }

      const overrideOptions = {
        revenuePerSqmMonthlyZAR: settings.revenuePerSqmMonthlyZAR,
      };
      computed = {
        ...computed,
        catchments: rerankCatchments(
          computed.catchments.map((z) =>
            applyTurnoverOverridesToZone(
              z,
              settings.captureLowPct,
              settings.captureHighPct,
              turnoverOverrides,
              overrideOptions,
            ),
          ),
        ),
        greenfield: rerankGreenfield(
          computed.greenfield.map((z) =>
            applyTurnoverOverridesToZone(
              z,
              settings.captureLowPct,
              settings.captureHighPct,
              turnoverOverrides,
              overrideOptions,
            ),
          ),
        ),
      };

      let matched = 0;
      let erpErr: string | null = null;

      toast.loading(`Matching ERP store sales (${monthLabel})…`, {
        id: 'map-simulate',
      });

      let dashboard = storesSalesQuery.data;
      if (!dashboard && !storesSalesQuery.isError) {
        const refreshed = await storesSalesQuery.refetch();
        dashboard = refreshed.data;
      }

      if (dashboard?.salesPerStore?.length) {
        const enriched = rerankCatchments(
          enrichCatchmentsWithDashboardRevenue(
            computed.catchments,
            branches,
            {
              salesPerStore: dashboard.salesPerStore,
              masterData: dashboard.masterData,
            },
            {
              startDate: dashboard.startDate ?? monthRange.startDate,
              endDate: dashboard.endDate ?? monthRange.endDate,
            },
          ),
        );
        matched = enriched.filter(
          (c) => c.actualRevenueZAR != null && c.actualRevenueZAR > 0,
        ).length;
        computed = { ...computed, catchments: enriched };
        if (matched === 0 && enriched.length > 0) {
          erpErr =
            'ERP sales loaded but no branches matched store codes/names — modelled potential only.';
        }
      } else if (storesSalesQuery.isError) {
        erpErr =
          'ERP store sales unavailable — showing modelled potential only.';
      } else if (dashboard && !dashboard.success) {
        erpErr =
          dashboard.errors?.[0]?.message ??
          'ERP store sales returned no rows — modelled potential only.';
      } else {
        erpErr =
          'ERP store sales returned no rows for this month — modelled potential only.';
      }

      setSimulationResult(computed, {
        erpMatchedStores: matched,
        erpError: erpErr,
        markers,
        filters: {
          country: '',
          province: '',
          city: area ? areaLabel : '',
          mode,
          areaLabel,
        },
        turnoverOverrides,
      });

      if (area) {
        const target = geocodedPlace
          ? buildRegionFocusFromCenterRadius(
              { lat: geocodedPlace.latitude, lng: geocodedPlace.longitude },
              settings.radiusMeters,
              geocodedPlace.formattedAddress || area,
            )
          : buildRegionFocusFromMarkers(areaMatchedMarkers, area);
        if (target) focusRegion(target);
      } else {
        focusRegion(null);
      }

      const scopeLabel = areaLabel;

      toast.success(
        `Simulation ready: ${computed.catchments.length} catchments, ${computed.greenfield.length} opportunities${matched ? ` · ${matched} with ERP (${monthLabel})` : ''}${scopeLabel ? ` · ${scopeLabel}` : ''}.`,
        { id: 'map-simulate', duration: 5000 },
      );
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Simulation failed';
      toast.error(message, { id: 'map-simulate' });
    } finally {
      setIsRunning(false);
    }
  }

  const captureLowPctDisplay = Math.round(settings.captureLowPct * 100);
  const captureHighPctDisplay = Math.round(settings.captureHighPct * 100);

  function renderZoneDetail(zone: SiteOpportunityZone) {
    if (!detailSim || selectedZoneId !== zone.id) return null;
    return (
      <ZoneDetailBody
        zone={zone}
        detailSim={detailSim}
        captureLowPctDisplay={captureLowPctDisplay}
        captureHighPctDisplay={captureHighPctDisplay}
        showStoreSizeSuggestion={isStoreSizeSuggestionEnabled(
          settings.suggestStoreSizeFromTurnover,
        )}
        competitorsByBrand={competitorsByBrand}
        workforce={zone.kind === 'catchment' ? catchmentWorkforce : null}
        workforceLoading={
          zone.kind === 'catchment' && teamCompositionQuery.isLoading
        }
        workforceError={
          zone.kind === 'catchment' && teamCompositionQuery.isError
        }
        repRows={zone.kind === 'catchment' ? catchmentRepRows : []}
        repsLoading={zone.kind === 'catchment' && teamTargetsQuery.isLoading}
        repsError={zone.kind === 'catchment' && teamTargetsQuery.isError}
      />
    );
  }

  return (
    <>
    <Dialog
      open={panelOpen}
      onOpenChange={(open) => {
        if (!open) closePanel();
      }}
    >
      <DialogContent className="flex max-h-[min(90vh,40rem)] w-full max-w-xl flex-col overflow-hidden sm:max-w-xl">
      <DialogHeader className="pr-8">
        <DialogTitle>{t('simulation.title')}</DialogTitle>
        <DialogDescription>
          {t('simulation.subtitle', {
            km: (settings.radiusMeters / 1000).toFixed(0),
            low: captureLowPctDisplay,
            high: captureHighPctDisplay,
          })}
        </DialogDescription>
      </DialogHeader>

      <div className="min-h-0 flex-1 overflow-y-auto px-1">
          <div className="space-y-4 text-sm">
            <p className="text-muted-foreground text-xs leading-relaxed">
              {t('simulation.intro')}
            </p>

            <div className="space-y-2">
              <p className="text-xs font-medium">{t('simulation.whatToSimulate')}</p>
              <div className="flex max-w-md flex-wrap gap-1">
                {MODE_OPTIONS.map((opt) => (
                  <Button
                    key={opt.value}
                    type="button"
                    size="sm"
                    variant={mode === opt.value ? 'default' : 'outline'}
                    className="h-7 flex-1 text-[11px]"
                    onClick={() => setMode(opt.value)}
                  >
                    {t(`simulation.modes.${opt.value}`)}
                  </Button>
                ))}
              </div>
              <div className="max-w-md space-y-1">
                <Label htmlFor="sim-area" className="text-[11px]">
                  {t('simulation.area')}
                </Label>
                <SimulationAreaInput
                  value={selectedArea}
                  suggestions={areaSuggestions}
                  onChange={setSelectedArea}
                  onCommit={(committed) => {
                    void focusMapOnArea(committed, {
                      allowGeocode: true,
                      force: true,
                    });
                  }}
                />
                <p className="text-muted-foreground text-[10px] leading-snug">
                  {t('simulation.areaHint')}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-x-4 gap-y-2">
              <div className="space-y-1">
                <Label htmlFor="sim-radius" className="text-[11px]">
                  {t('simulation.radiusKm')}
                </Label>
                <GroupedNumberInput
                  id="sim-radius"
                  value={settings.radiusMeters / 1000}
                  allowDecimal
                  min={1}
                  max={20}
                  onValueChange={(km) => {
                    setSettings((s) => ({
                      ...s,
                      radiusMeters: Math.round(km * 1000),
                    }));
                  }}
                  placeholder="5"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="sim-sep" className="text-[11px]">
                  {t('simulation.distToBranch')}
                </Label>
                <GroupedNumberInput
                  id="sim-sep"
                  value={settings.minBranchSeparationKm}
                  min={0}
                  max={50}
                  onValueChange={(v) => {
                    setSettings((s) => ({ ...s, minBranchSeparationKm: v }));
                  }}
                  placeholder="10"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="sim-cap-low" className="text-[11px]">
                  {t('simulation.captureLowPct')}
                </Label>
                <GroupedNumberInput
                  id="sim-cap-low"
                  value={captureLowPctDisplay}
                  min={1}
                  max={100}
                  onValueChange={(v) => {
                    setSettings((s) => ({
                      ...s,
                      captureLowPct: Math.min(1, Math.max(0.01, v / 100)),
                    }));
                  }}
                  placeholder="5"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="sim-cap-high" className="text-[11px]">
                  {t('simulation.captureHighPct')}
                </Label>
                <GroupedNumberInput
                  id="sim-cap-high"
                  value={captureHighPctDisplay}
                  min={1}
                  max={100}
                  onValueChange={(v) => {
                    setSettings((s) => ({
                      ...s,
                      captureHighPct: Math.min(1, Math.max(0.01, v / 100)),
                    }));
                  }}
                  placeholder="20"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="sim-topn" className="text-[11px]">
                  {t('simulation.topNOpportunities')}
                </Label>
                <GroupedNumberInput
                  id="sim-topn"
                  value={settings.topN}
                  min={3}
                  max={30}
                  onValueChange={(v) => {
                    setSettings((s) => ({ ...s, topN: Math.round(v) }));
                  }}
                  placeholder="5"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="sim-revenue-sqm" className="text-[11px]">
                  {t('simulation.revenuePerSqm')}
                </Label>
                <GroupedNumberInput
                  id="sim-revenue-sqm"
                  value={settings.revenuePerSqmMonthlyZAR ?? 1_500}
                  min={100}
                  max={10_000}
                  onValueChange={(v) => {
                    setSettings((s) => ({
                      ...s,
                      revenuePerSqmMonthlyZAR: Math.max(0, v),
                    }));
                  }}
                  placeholder="1,500"
                />
              </div>
            </div>

            <div className="flex items-start justify-between gap-3 rounded-md border px-2.5 py-2">
              <div className="min-w-0 space-y-0.5">
                <Label
                  htmlFor="sim-suggest-size"
                  className="text-[11px] leading-snug"
                >
                  {t('simulation.suggestStoreSize')}
                </Label>
                <p className="text-muted-foreground text-[10px] leading-snug">
                  {t('simulation.suggestStoreSizeHint')}
                </p>
              </div>
              <Switch
                id="sim-suggest-size"
                size="sm"
                checked={isStoreSizeSuggestionEnabled(
                  settings.suggestStoreSizeFromTurnover,
                )}
                onCheckedChange={(checked) => {
                  setSettings((s) => ({
                    ...s,
                    suggestStoreSizeFromTurnover: checked,
                  }));
                }}
                className="mt-0.5 data-[state=checked]:bg-green-600 data-[state=unchecked]:bg-red-500"
              />
            </div>

            <div className="space-y-2">
              <p className="text-xs font-medium">{t('simulation.brandTurnover')}</p>
              <div className="grid gap-1.5 sm:grid-cols-2">
                {EDITABLE_BRANDS.map((brand) => (
                  <div
                    key={brand}
                    className="flex items-center justify-between gap-2"
                  >
                    <Label
                      htmlFor={`brand-${brand}`}
                      className="text-muted-foreground w-28 shrink-0 truncate text-[11px]"
                    >
                      {brand}
                    </Label>
                    <GroupedNumberInput
                      id={`brand-${brand}`}
                      value={brandTurnovers[brand]}
                      min={100_000}
                      onValueChange={(v) => {
                        if (v <= 0) return;
                        setBrandTurnovers((prev) => ({ ...prev, [brand]: v }));
                      }}
                      className="h-7 w-28"
                      placeholder="5,000,000"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="w-full"
                disabled={!userRef || savePrefsMutation.isPending}
                onClick={() => void handleSaveSettings()}
              >
                {savePrefsMutation.isPending ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Save className="size-3.5" />
                )}
                {savePrefsMutation.isPending ? t('simulation.saving') : t('simulation.saveSettings')}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full"
                onClick={resetDefaults}
                disabled={savePrefsMutation.isPending}
              >
                <RotateCcw className="size-3.5" />
                {t('simulation.resetDefaults')}
              </Button>
            </div>
          </div>
      </div>

      <div className="flex shrink-0 justify-end border-t pt-3">
        <Button
          type="button"
          size="sm"
          onClick={() => void handleRunSimulation()}
          disabled={
            isRunning ||
            branchesQuery.isLoading ||
            competitorsQuery.isLoading
          }
        >
          {isRunning ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <Sparkles className="size-3.5" />
          )}
          {isRunning ? t('simulation.running') : t('simulation.startSimulation')}
        </Button>
      </div>
      </DialogContent>
    </Dialog>
    {isActive && result ? (
      <aside className="bg-background/95 absolute top-3 right-3 bottom-3 z-30 flex w-[min(100%-1.5rem,22rem)] flex-col overflow-hidden rounded-lg border shadow-lg backdrop-blur">
        <div className="shrink-0 border-b px-3 py-2">
          <p className="text-sm font-semibold">{t('simulation.resultsTitle')}</p>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-3 py-3">
          <div className="space-y-4 text-sm">
            {result?.warnings?.length ? (
              <div className="rounded-md border border-amber-500/30 bg-amber-50/50 px-2.5 py-2 text-[11px] text-amber-900 dark:bg-amber-950/20 dark:text-amber-100">
                <div className="mb-1 flex items-center gap-1 font-medium">
                  <AlertTriangle className="size-3" />
                  {t('simulation.dataQuality')}
                </div>
                <ul className="list-disc space-y-0.5 pl-3.5">
                  {result.warnings.slice(0, 3).map((w) => (
                    <li key={w}>{w}</li>
                  ))}
                </ul>
              </div>
            ) : null}

            {erpError ? (
              <p className="text-muted-foreground text-[11px]">{erpError}</p>
            ) : null}

            {runFilters ? (
              <p className="text-muted-foreground rounded-md border bg-muted/40 px-2.5 py-1.5 text-[11px]">
                Scoped to{' '}
                <span className="text-foreground font-medium">
                  {[
                    runFilters.areaLabel?.trim() ||
                      runFilters.city.trim() ||
                      'Whole map',
                    modeLabel(runFilters.mode),
                  ].join(' · ')}
                </span>
              </p>
            ) : null}

            {result ? (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <h3 className="flex items-center gap-1 text-xs font-semibold">
                      <Store className="size-3.5" />
                      Catchments ({result.catchments.length})
                    </h3>
                    {erpMatchedStores > 0 ? (
                      <span className="text-muted-foreground text-[10px]">
                        {erpMatchedStores} ERP · {monthLabel}
                      </span>
                    ) : null}
                  </div>
                  <div className="space-y-1">
                    {result.catchments.map((z) => (
                      <ZoneAccordionRow
                        key={z.id}
                        zone={z}
                        selected={selectedZoneId === z.id}
                        onOpenChange={(open) =>
                          selectZone(open ? z.id : null)
                        }
                        showStoreSizeSuggestion={isStoreSizeSuggestionEnabled(
                          settings.suggestStoreSizeFromTurnover,
                        )}
                        detailContent={renderZoneDetail(z)}
                      />
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <h3 className="flex items-center gap-1 text-xs font-semibold">
                    <MapPin className="size-3.5" />
                    Opportunities ({result.greenfield.length})
                  </h3>
                  <div className="space-y-1">
                    {result.greenfield.map((z) => (
                      <ZoneAccordionRow
                        key={z.id}
                        zone={z}
                        selected={selectedZoneId === z.id}
                        onOpenChange={(open) =>
                          selectZone(open ? z.id : null)
                        }
                        showStoreSizeSuggestion={isStoreSizeSuggestionEnabled(
                          settings.suggestStoreSizeFromTurnover,
                        )}
                        detailContent={renderZoneDetail(z)}
                      />
                    ))}
                  </div>
                </div>

                {!selectedZoneId ? (
                  <p className="text-muted-foreground text-xs">
                    Expand a catchment or opportunity row for detail.
                  </p>
                ) : null}
              </div>
            ) : (
              <p className="text-muted-foreground text-xs">
                Run a simulation from Settings to see results here.
              </p>
            )}
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t px-3 py-2">
          <ExportSimulationButton />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              clearSimulation();
              toast.success('Simulation overlay cleared');
            }}
          >
            <X className="size-3.5" />
            Clear overlay
          </Button>
          <Button type="button" size="sm" onClick={() => openPanel('configure')}>
            <Sparkles className="size-3.5" />
            Re-run simulation
          </Button>
        </div>
      </aside>
    ) : null}
    </>
  );
}
