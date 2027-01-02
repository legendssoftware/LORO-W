import { describe, expect, it } from 'vitest';
import {
  buildTravelAnalysisDocument,
  buildTravelAnalysisFilename,
  clusterCommonAreas,
  formatHoursMinutes,
  normalizeClientKey,
  normalizeStopArea,
  parseFuelNumber,
} from '@/lib/travel-analysis/build-travel-analysis-document';
import {
  TRAVEL_ANALYSIS_DISCLAIMER,
  type TravelAnalysisPayload,
  type TravelAnalysisStopRow,
} from '@/lib/travel-analysis/travel-analysis-types';

function stop(overrides: Partial<TravelAnalysisStopRow>): TravelAnalysisStopRow {
  return {
    user: 'Kheu Mokganedi',
    date: '2026-09-15',
    place: '-',
    arrived: '09:00',
    left: '09:20',
    dwellMin: 20,
    batteryIn: '-',
    batteryOut: '-',
    lat: '-',
    lng: '-',
    ...overrides,
  };
}

function samplePayload(overrides?: Partial<TravelAnalysisPayload>): TravelAnalysisPayload {
  return {
    fromYmd: '2026-09-01',
    toYmd: '2026-09-16',
    timezone: 'Africa/Johannesburg',
    generatedAtIso: '2026-09-16T11:00:00.000Z',
    organisationName: 'BitDrywall',
    summary: {
      user: 'Kheu Mokganedi',
      vehicleLabel: 'Toyota Hilux',
      fuelTypeLabel: 'Diesel',
      ratedKmPerLitreLabel: '12 km/L (fleet default)',
      branch: 'Gaborone',
      recordedDistanceKm: 140,
      commuteDeductedKm: 40,
      visits: 6,
      petrolClaimCount: 2,
      petrolClaimAmount: 1000,
      fuelLitresUsed: 8.3,
      fuelPricePerLitre: 'R 23.00/L',
      country: 'South Africa',
      region: 'Gauteng (inland)',
      stops: 4,
      travelMin: 180,
      stopMin: 90,
      avgStopMin: 23,
      distanceKm: 100,
      fuelRefundAmount: 190.9,
    },
    daily: [
      {
        user: 'Kheu Mokganedi',
        date: '2026-09-15',
        recordedDistanceKm: 80,
        commuteDeductedKm: 20,
        travelMin: 120,
        stopMin: 40,
        startPlace: 'Sandton, Gauteng',
        endPlace: 'Midrand, Gauteng',
        country: 'South Africa',
        region: 'Gauteng (inland)',
        fuelTypeLabel: 'Diesel',
        ratedKmPerLitre: '12 km/L (fleet default)',
        fuelPricePerLitre: 'R 23.00/L',
        fuelLitres: '5.0 L',
        fuelRand: 'R 115.00',
        minBattery: '80',
        avgBattery: '72',
        distanceKm: 60,
      },
      {
        user: 'Kheu Mokganedi',
        date: '2026-09-16',
        recordedDistanceKm: 60,
        commuteDeductedKm: 20,
        travelMin: 60,
        stopMin: 50,
        startPlace: 'Sandton, Gauteng',
        endPlace: 'Pretoria, Gauteng',
        country: 'South Africa',
        region: 'Gauteng (inland)',
        fuelTypeLabel: 'Diesel',
        ratedKmPerLitre: '12 km/L (fleet default)',
        fuelPricePerLitre: '-',
        fuelLitres: '-',
        fuelRand: '-',
        minBattery: '-',
        avgBattery: '-',
        distanceKm: 40,
      },
    ],
    stops: [
      stop({
        place: 'Sandton City, Sandton, Gauteng, South Africa',
        dwellMin: 45,
      }),
      stop({
        place: 'Sandton City, Sandton, Gauteng, South Africa',
        dwellMin: 30,
      }),
      stop({
        place: '-',
        lat: '-26.1076',
        lng: '28.0567',
        dwellMin: 10,
      }),
      stop({
        place: 'Midrand, Gauteng',
        date: '2026-09-16',
        dwellMin: 80,
      }),
    ],
    visitCount: 6,
    movingSampleCount: 12,
    stoppedSampleCount: 8,
    ...overrides,
  };
}

describe('parseFuelNumber', () => {
  it('reads formatted fuel cells', () => {
    expect(parseFuelNumber('R 23.45/L')).toBe(23.45);
    expect(parseFuelNumber('5.0 L')).toBe(5);
    expect(parseFuelNumber('-')).toBe(0);
  });
});

describe('formatHoursMinutes', () => {
  it('formats hours and minutes', () => {
    expect(formatHoursMinutes(0)).toBe('0m');
    expect(formatHoursMinutes(43)).toBe('43m');
    expect(formatHoursMinutes(120)).toBe('2h');
    expect(formatHoursMinutes(183)).toBe('3h 3m');
  });
});

describe('normalizeStopArea', () => {
  it('uses the first meaningful address parts', () => {
    expect(
      normalizeStopArea({
        place: 'Sandton City, Sandton, Gauteng, South Africa',
        lat: '-',
        lng: '-',
      }),
    ).toBe('Sandton City, Sandton');
  });

  it('falls back to rounded coordinates', () => {
    expect(
      normalizeStopArea({
        place: '-',
        lat: '-26.10761',
        lng: '28.05672',
      }),
    ).toBe('-26.108, 28.057');
  });

  it('keeps a split house number with the street and the suburb', () => {
    expect(
      normalizeStopArea({
        place: '148, 150 Van Riebeeck Ave, Denver, Johannesburg, South Africa',
        lat: '-',
        lng: '-',
      }),
    ).toBe('148 150 Van Riebeeck Ave, Denver');
  });

  it('drops an Open Location Code and keeps the locality', () => {
    expect(
      normalizeStopArea({
        place: 'V62H+F7 Kempton Park',
        lat: '-26.1',
        lng: '28.2',
      }),
    ).toBe('Kempton Park');
  });
});

describe('clusterCommonAreas', () => {
  it('ranks by stop count and caps dwell share', () => {
    const areas = clusterCommonAreas(samplePayload().stops);
    expect(areas[0]?.area).toBe('Sandton City, Sandton');
    expect(areas[0]?.stops).toBe(2);
    expect(areas[0]?.dwellMin).toBe(75);
    expect(areas.length).toBeLessThanOrEqual(12);
    const shareSum = areas.reduce((sum, area) => sum + area.dwellSharePct, 0);
    expect(shareSum).toBeGreaterThan(90);
  });
});

describe('buildTravelAnalysisDocument', () => {
  it('builds KPIs, areas, patterns, and fuel totals from the payload', () => {
    const document = buildTravelAnalysisDocument(samplePayload(), 'Fallback');
    expect(document.meta.title).toBe('Travel analysis — Kheu Mokganedi');
    expect(document.kpis.billableKm).toBe(100);
    expect(document.kpis.visits).toBe(6);
    expect(document.kpis.claimsLabel).toBe('R1000 - 2');
    expect(document.vehicleBasis.fuelGrade).toBe('Diesel (national avg)');
    expect(document.vehicleBasis.isFleetDefault).toBe(true);
    expect(document.days).toHaveLength(2);
    expect(document.days[0]?.visitCount).toBe(0);
    expect(document.days[1]?.fuelLitres).toBe('—');
    expect(document.visits).toEqual([]);
    expect(document.clients).toEqual([]);
    expect(document.areas[0]?.area).toBe('Sandton City, Sandton');
    expect(document.patterns.daysWithMovement).toBe(2);
    expect(document.patterns.dwellBrief).toBe(1);
    expect(document.patterns.dwellWorking).toBe(2);
    expect(document.patterns.dwellLong).toBe(1);
    expect(document.patterns.typicalStart).toBe('Sandton');
    expect(document.fuelTotals.daysWithFuel).toBe(1);
    expect(document.disclaimer).toBe(TRAVEL_ANALYSIS_DISCLAIMER);
  });

  it('still builds a cover when the range is empty', () => {
    const document = buildTravelAnalysisDocument(
      {
        fromYmd: '2026-09-16',
        toYmd: '2026-09-16',
        timezone: 'Africa/Johannesburg',
        generatedAtIso: '2026-09-16T11:00:00.000Z',
        organisationName: 'BitDrywall',
        summary: null,
        daily: [],
        stops: [],
        visitCount: 0,
        movingSampleCount: 0,
        stoppedSampleCount: 0,
      },
      'Kheu Mokganedi',
    );
    expect(document.meta.userName).toBe('Kheu Mokganedi');
    expect(document.kpis.billableKm).toBe(0);
    expect(document.days).toEqual([]);
    expect(document.areas).toEqual([]);
    expect(document.visits).toEqual([]);
    expect(document.clients).toEqual([]);
    expect(document.kpis.claimsLabel).toBe('—');
  });

  it('lists every visit, counts WhatsApp, and measures km from the usual start', () => {
    const document = buildTravelAnalysisDocument(
      samplePayload({
        daily: [
          {
            user: 'Kheu Mokganedi',
            date: '2026-09-15',
            recordedDistanceKm: 80,
            commuteDeductedKm: 20,
            travelMin: 120,
            stopMin: 40,
            startPlace: '12 Main Rd, Sandton',
            endPlace: 'Midrand, Gauteng',
            country: 'South Africa',
            region: 'Gauteng (inland)',
            fuelTypeLabel: 'Diesel',
            ratedKmPerLitre: '12 km/L',
            fuelPricePerLitre: 'R 23.00/L',
            fuelLitres: '5.0 L',
            fuelRand: 'R 115.00',
            minBattery: '80',
            avgBattery: '72',
            distanceKm: 60,
          },
        ],
        stops: [
          stop({
            place: '12 Main Rd, Sandton',
            lat: '-26.1',
            lng: '28.05',
            dwellMin: 20,
          }),
        ],
        visits: [
          {
            date: '2026-09-15',
            time: '10:00',
            client: 'Acme',
            siteName: 'Acme Yard',
            place: '9 Kroep St, Rustenburg, North West',
            method: 'WhatsApp',
            minutes: 30,
            lat: '-25.7',
            lng: '27.2',
          },
          {
            date: '2026-09-15',
            time: '09:00',
            client: 'Acme',
            siteName: 'Acme Yard',
            place: '9 Kroep St, Rustenburg, North West',
            method: 'Physical',
            minutes: 15,
            lat: '-25.7',
            lng: '27.2',
          },
          {
            date: '2026-09-15',
            time: '11:00',
            client: '',
            siteName: 'Phone Only',
            place: '-',
            method: 'Telephone',
            minutes: 5,
            lat: '-',
            lng: '-',
          },
        ],
      }),
      'Fallback',
    );

    expect(document.days[0]?.visitCount).toBe(1);
    expect(document.kpis.visits).toBe(6);
    expect(document.visits.map((visit) => visit.time)).toEqual(['09:00', '10:00', '11:00']);
    expect(document.visits[0]).toMatchObject({
      client: 'Acme',
      siteName: 'Acme Yard',
      area: '9 Kroep St, Rustenburg',
      method: 'Physical',
      timeLabel: '15m',
    });
    const acme = document.clients.find((row) => row.client === 'Acme');
    expect(acme).toMatchObject({
      siteName: 'Acme Yard',
      area: '9 Kroep St, Rustenburg',
      visits: 2,
      timeLabel: '45m',
      whatsApp: 1,
    });
    expect(acme?.kmFromHome).toBeCloseTo(96, 0);
    const phone = document.clients.find((row) => row.siteName === 'Phone Only');
    expect(phone?.client).toBe('Phone Only');
    expect(phone?.kmFromHome).toBeNull();
  });
});

describe('buildTravelAnalysisFilename', () => {
  it('uses the selected range', () => {
    expect(buildTravelAnalysisFilename('2026-09-01', '2026-09-16')).toBe(
      'travel-analysis-2026-09-01-to-2026-09-16.pdf',
    );
  });
});

describe('travel analysis PDF fixes (missing minutes dash & Clients table)', () => {
  it('shows a dash only when minutesMissing is true and keeps real 0m values as 0m', () => {
    const base = samplePayload();
    const document = buildTravelAnalysisDocument(
      samplePayload({
        daily: [
          {
            ...base.daily[0]!,
            date: '2026-12-01',
            recordedDistanceKm: 0,
            commuteDeductedKm: 0,
            distanceKm: 0,
            travelMin: 0,
            stopMin: 0,
            minutesMissing: true,
          },
          {
            ...base.daily[0]!,
            date: '2026-12-02',
            travelMin: 30,
            stopMin: 0,
          },
          {
            ...base.daily[0]!,
            date: '2026-12-03',
            travelMin: 0,
            stopMin: 25,
          },
        ],
      }),
      'Fallback',
    );

    expect(document.days[0]).toMatchObject({ date: '2026-12-01', travelLabel: '—', stopLabel: '—' });
    expect(document.days[1]).toMatchObject({ date: '2026-12-02', travelLabel: '30m', stopLabel: '0m' });
    expect(document.days[2]).toMatchObject({ date: '2026-12-03', travelLabel: '0m', stopLabel: '25m' });
  });

  it('normalises trim, case, leading [CODE], and punctuation without fuzzy-merging spelling variants', () => {
    expect(normalizeClientKey('  [LAB02] LABBAYK T/A. ')).toBe('labbayk t a');
    expect(normalizeClientKey('LABBAYK T/A')).toBe('labbayk t a');
    expect(normalizeClientKey('Labbyk')).toBe('labbyk');

    const document = buildTravelAnalysisDocument(
      samplePayload({
        visits: [
          {
            date: '2026-12-05',
            time: '09:00',
            client: '[LAB02] LABBAYK T/A',
            siteName: 'LABBAYK T/A',
            place: '10 Main St, Denver, Gauteng',
            method: 'Physical',
            minutes: 20,
            lat: '-26.2',
            lng: '28.1',
          },
          {
            date: '2026-12-06',
            time: '10:00',
            client: '  Labbayk T/A. ',
            siteName: '-',
            place: '10 Main St, Denver, Gauteng',
            method: 'Physical',
            minutes: 15,
            lat: '-26.2',
            lng: '28.1',
          },
          {
            date: '2026-12-07',
            time: '11:00',
            client: 'Labbyk',
            siteName: '-',
            place: '10 Main St, Denver, Gauteng',
            method: 'Physical',
            minutes: 10,
            lat: '-26.2',
            lng: '28.1',
          },
          {
            date: '2026-12-08',
            time: '12:00',
            client: 'Easybuild laudium',
            siteName: '-',
            place: '5 First Ave, Laudium, Gauteng',
            method: 'Physical',
            minutes: 10,
            lat: '-25.78',
            lng: '28.1',
          },
          {
            date: '2026-12-09',
            time: '12:30',
            client: 'Easibiild',
            siteName: '-',
            place: '5 First Ave, Laudium, Gauteng',
            method: 'Physical',
            minutes: 10,
            lat: '-25.78',
            lng: '28.1',
          },
        ],
      }),
      'Fallback',
    );

    const labbayk = document.clients.find((c) => normalizeClientKey(c.client) === 'labbayk t a');
    const labbyk = document.clients.find((c) => c.client === 'Labbyk');
    const easybuild = document.clients.find((c) => c.client === 'Easybuild laudium');
    const easibiild = document.clients.find((c) => c.client === 'Easibiild');

    expect(labbayk?.visits).toBe(2);
    expect(labbyk?.visits).toBe(1);
    expect(easybuild?.visits).toBe(1);
    expect(easibiild?.visits).toBe(1);
  });

  it('uses physical-visit area for mixed remote/physical clients, "Remote" for remote-only clients, and "Unnamed check-in" for blank names', () => {
    const base = samplePayload();
    const document = buildTravelAnalysisDocument(
      samplePayload({
        daily: [
          {
            ...base.daily[0]!,
            startPlace: '21 Myrtle Ave, Thornhill Estate',
          },
        ],
        stops: [
          stop({
            place: '21 Myrtle Ave, Thornhill Estate',
            lat: '-26.1',
            lng: '28.15',
            dwellMin: 20,
          }),
        ],
        visits: [
          {
            date: '2026-12-10',
            time: '08:00',
            client: 'WhatsApp Only Co',
            siteName: '-',
            place: '21 Myrtle Ave, Thornhill Estate, Gauteng',
            method: 'WhatsApp',
            minutes: 10,
            lat: '-26.1',
            lng: '28.15',
          },
          {
            date: '2026-12-10',
            time: '09:00',
            client: 'Mixed Client',
            siteName: '-',
            place: '21 Myrtle Ave, Thornhill Estate, Gauteng',
            method: 'WhatsApp',
            minutes: 5,
            lat: '-26.1',
            lng: '28.15',
          },
          {
            date: '2026-12-10',
            time: '09:30',
            client: 'Mixed Client',
            siteName: '-',
            place: '21 Myrtle Ave, Thornhill Estate, Gauteng',
            method: 'Telephone',
            minutes: 5,
            lat: '-26.1',
            lng: '28.15',
          },
          {
            date: '2026-12-10',
            time: '11:00',
            client: 'Mixed Client',
            siteName: '-',
            place: '44 Industrial Rd, Centurion, Gauteng',
            method: 'Physical',
            minutes: 30,
            lat: '-25.86',
            lng: '28.19',
          },
          {
            date: '2026-12-11',
            time: '13:00',
            client: '',
            siteName: '-',
            place: '12 Oak St, Midrand, Gauteng',
            method: 'Physical',
            minutes: 15,
            lat: '-25.99',
            lng: '28.12',
          },
          {
            date: '2026-12-11',
            time: '14:00',
            client: '-',
            siteName: '',
            place: '12 Oak St, Midrand, Gauteng',
            method: 'Physical',
            minutes: 10,
            lat: '-25.99',
            lng: '28.12',
          },
        ],
      }),
      'Fallback',
    );

    const waOnly = document.clients.find((c) => c.client === 'WhatsApp Only Co');
    expect(waOnly).toMatchObject({ area: 'Remote', visits: 1, whatsApp: 1, kmFromHome: null });

    const mixed = document.clients.find((c) => c.client === 'Mixed Client');
    expect(mixed).toMatchObject({ area: '44 Industrial Rd, Centurion', visits: 3, whatsApp: 1 });
    expect(mixed?.kmFromHome).not.toBeNull();
    expect(mixed!.kmFromHome!).toBeGreaterThan(20);

    const unnamed = document.clients.find((c) => c.client === 'Unnamed check-in');
    expect(unnamed).toMatchObject({ siteName: '—', visits: 2, timeLabel: '25m' });
  });
});
