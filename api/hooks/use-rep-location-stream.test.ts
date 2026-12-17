import { describe, expect, it } from 'vitest';
import { patchLatestLocations, reconnectDelayMs } from './use-rep-location-stream';
import type { LatestRepLocation, LatestRepLocationsData, RepPositionEvent } from '@/api/types/tracking';

function rep(clerkUserId: string, recordedAt: string): LatestRepLocation {
  return {
    user: { uid: 1, clerkUserId, name: 'A', surname: 'B', email: 'a@b.c' },
    latitude: -26.2,
    longitude: 28.0,
    address: '1 Old St',
    recordedAt,
    liveness: 'delayed',
    ageSeconds: 600,
  };
}

const data = (locations: LatestRepLocation[]): LatestRepLocationsData => ({
  locations,
  maxAgeHours: 2,
  asOf: '2026-12-16T10:00:00.000Z',
});

const event = (overrides: Partial<RepPositionEvent> = {}): RepPositionEvent => ({
  ownerClerkUserId: 'user_1',
  latitude: -26.3,
  longitude: 28.1,
  recordedAt: '2026-12-16T10:05:00.000Z',
  accuracy: 8,
  speed: 4,
  heading: 90,
  batteryLevel: 70,
  ...overrides,
});

describe('patchLatestLocations', () => {
  it('moves a known rep and marks the pin live', () => {
    const current = data([rep('user_1', '2026-12-16T10:00:00.000Z')]);
    const next = patchLatestLocations(current, event());
    expect(next?.locations[0]).toMatchObject({ latitude: -26.3, liveness: 'live', ageSeconds: 0, address: null });
  });

  it('returns null for a rep that is not in the cache so the caller can refetch', () => {
    expect(patchLatestLocations(data([rep('user_2', '2026-12-16T10:00:00.000Z')]), event())).toBeNull();
    expect(patchLatestLocations(undefined, event())).toBeNull();
  });

  it('ignores an event older than the pin it would replace', () => {
    const current = data([rep('user_1', '2026-12-16T10:10:00.000Z')]);
    expect(patchLatestLocations(current, event())).toBe(current);
  });
});

describe('reconnectDelayMs', () => {
  it('backs off with jitter and caps at one minute', () => {
    expect(reconnectDelayMs(0, () => 0)).toBe(1_000);
    expect(reconnectDelayMs(0, () => 1)).toBe(2_000);
    expect(reconnectDelayMs(2, () => 0)).toBe(4_000);
    expect(reconnectDelayMs(20, () => 1)).toBe(60_000);
  });
});
