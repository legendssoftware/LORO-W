import { describe, expect, it } from 'vitest';
import type { BranchCatchmentOpportunity } from '@/api/types/site-opportunity';
import { buildCaptureTimeline } from '@/lib/site-opportunity/compute/capture-phases';
import {
  buildPeriodProjectionStatus,
  buildTurnoverSimulation,
  formatOpeningDateLabel,
  milestoneIndexForMonthsOpen,
  monthsOpenSince,
  projectionTrafficStatus,
  projectionTrafficStatusLabel,
  type TurnoverMilestone,
} from '@/lib/site-opportunity/turnover-simulation';

const milestones: TurnoverMilestone[] = [
  {
    label: '0–5 months',
    month: 5,
    fromMonth: 0,
    lowMonthlyZAR: 100_000,
    midMonthlyZAR: 200_000,
    highMonthlyZAR: 300_000,
  },
  {
    label: '6–12 months',
    month: 12,
    fromMonth: 6,
    lowMonthlyZAR: 200_000,
    midMonthlyZAR: 400_000,
    highMonthlyZAR: 600_000,
  },
  {
    label: '13–18 months',
    month: 18,
    fromMonth: 13,
    lowMonthlyZAR: 300_000,
    midMonthlyZAR: 500_000,
    highMonthlyZAR: 800_000,
  },
  {
    label: '19–24 months',
    month: 24,
    fromMonth: 19,
    lowMonthlyZAR: 400_000,
    midMonthlyZAR: 700_000,
    highMonthlyZAR: 1_000_000,
  },
  {
    label: '25–36 months',
    month: 36,
    fromMonth: 25,
    lowMonthlyZAR: 500_000,
    midMonthlyZAR: 900_000,
    highMonthlyZAR: 1_200_000,
  },
];

describe('monthsOpenSince', () => {
  it('returns whole months since opening date', () => {
    expect(monthsOpenSince('2025-01-15', new Date('2025-07-20T12:00:00Z'))).toBe(6);
  });

  it('returns null when opening date is missing', () => {
    expect(monthsOpenSince(null)).toBeNull();
    expect(monthsOpenSince('')).toBeNull();
  });
});

describe('milestoneIndexForMonthsOpen', () => {
  it('maps months into the correct period bands', () => {
    expect(milestoneIndexForMonthsOpen(0, milestones)).toBe(0);
    expect(milestoneIndexForMonthsOpen(5, milestones)).toBe(0);
    expect(milestoneIndexForMonthsOpen(6, milestones)).toBe(1);
    expect(milestoneIndexForMonthsOpen(19, milestones)).toBe(3);
    expect(milestoneIndexForMonthsOpen(40, milestones)).toBe(4);
  });
});

describe('projectionTrafficStatus', () => {
  it('returns green / yellow / red from Low–Expected bands', () => {
    expect(projectionTrafficStatus(500_000, 200_000, 400_000)).toBe('green');
    expect(projectionTrafficStatus(400_000, 200_000, 400_000)).toBe('green');
    expect(projectionTrafficStatus(250_000, 200_000, 400_000)).toBe('yellow');
    expect(projectionTrafficStatus(150_000, 200_000, 400_000)).toBe('red');
  });

  it('returns neutral without actual or bands', () => {
    expect(projectionTrafficStatus(null, 200_000, 400_000)).toBe('neutral');
    expect(projectionTrafficStatus(250_000, null, 400_000)).toBe('neutral');
  });
});

describe('buildPeriodProjectionStatus', () => {
  it('picks the current period and status from opening date + actual', () => {
    const status = buildPeriodProjectionStatus({
      openingDate: '2025-01-01',
      actualMonthlyZAR: 250_000,
      milestones,
      asOf: new Date('2025-08-01T00:00:00Z'),
    });

    expect(status.monthsOpen).toBe(7);
    expect(status.currentMilestone?.label).toBe('6–12 months');
    expect(status.status).toBe('yellow');
  });
});

describe('formatOpeningDateLabel', () => {
  it('formats ISO dates for display', () => {
    expect(formatOpeningDateLabel('2025-07-07')).toBe('7 Jul 2025');
    expect(formatOpeningDateLabel(null)).toBeNull();
    expect(projectionTrafficStatusLabel('red')).toBe('Behind projection');
    expect(projectionTrafficStatusLabel('green')).toBe('On target');
  });
});

describe('buildTurnoverSimulation', () => {
  function catchment(overrides?: Partial<BranchCatchmentOpportunity>): BranchCatchmentOpportunity {
    const potentialLowZAR = 500_000;
    const potentialHighZAR = 2_000_000;
    return {
      kind: 'catchment',
      id: 'c-1',
      rank: 1,
      branchId: '1',
      branchName: 'BitSandton',
      address: null,
      lat: -26.1,
      lng: 28.05,
      radiusMeters: 5000,
      clientCount: 5,
      competitorCount: 2,
      competitorsMissingGeo: 0,
      byBrand: [],
      addressablePoolZAR: 4_000_000,
      potentialLowZAR,
      potentialHighZAR,
      opportunityScore: 1,
      actualRevenueZAR: 900_000,
      openingDate: '2025-01-01',
      captureTimeline: buildCaptureTimeline(potentialLowZAR, potentialHighZAR),
      monthsToTargetMid: 18,
      ...overrides,
    };
  }

  it('exposes period projected vs actual traffic light on the simulation', () => {
    const sim = buildTurnoverSimulation(catchment(), {
      actualRevenueZAR: 900_000,
      openingDate: '2025-01-01',
      asOf: new Date('2025-08-01T00:00:00Z'),
    });

    expect(sim.periodStatus.monthsOpen).toBe(7);
    expect(sim.periodStatus.currentMilestone?.label).toBe('6–12 months');
    expect(sim.periodStatus.status).not.toBe('neutral');
    expect(sim.milestones[0]?.fromMonth).toBe(0);
    expect(sim.milestones[1]?.fromMonth).toBe(6);
  });
});
