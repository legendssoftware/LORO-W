import { describe, expect, it } from 'vitest';
import { buildMonthHighlightCards, dailySeriesFromDays } from './attendance-streak-calendar';
import type { MonthlyAttendanceDay } from '@/api/types';

const t = (key: string) => key;

describe('buildMonthHighlightCards', () => {
  it('builds attended, missed and remaining cards, with mini charts', () => {
    const cards = buildMonthHighlightCards(
      t,
      { workedMinutes: 600, attended: 3, missed: 1, remainingMinutes: 120 },
      480,
      { isLoading: false, isError: false },
      { hours: [8, 7], attended: [1, 1, 0], missed: [0, 1], remaining: [0, 1] }
    );
    expect(cards.map((card) => card.id)).toEqual(['month-attended', 'month-missed', 'month-remaining']);
    expect(cards[0]?.value).toBe('3');
    expect(cards[0]?.sparkline).toEqual([1, 1, 0]);
    expect(cards[1]?.value).toBe('1');
    expect(cards[1]?.sparkline).toEqual([0, 1]);
    expect(cards[2]?.miniBars).toEqual([{ value: 0 }, { value: 1 }]);
    expect(cards[2]?.progress).toBeCloseTo(600 / 720);
  });

  it('shows placeholders and forwards loading state when there is no summary yet', () => {
    const cards = buildMonthHighlightCards(t, null, null, { isLoading: true, isError: false });
    expect(cards.every((card) => card.isLoading)).toBe(true);
    expect(cards.every((card) => card.value === '—')).toBe(true);
    expect(cards[2]?.progress).toBeNull();
  });
});

describe('dailySeriesFromDays', () => {
  it('turns attended weekdays into hours and flags missed weekdays', () => {
    const days = [
      day('2026-12-01', 2, 'attended', '8h'),
      day('2026-12-02', 3, 'missed'),
      day('2026-12-06', 0, 'missed'),
    ];
    const series = dailySeriesFromDays(days);
    expect(series.hours[0]).toBe(8);
    expect(series.attended).toEqual([1, 0, 0]);
    expect(series.missed).toEqual([0, 1, 0]);
    expect(series.remaining[0]).toBe(0);
    expect(series.remaining[1]).toBe(8);
    expect(series.remaining[2]).toBe(0);
  });
});

function day(
  date: string,
  dayOfWeek: number,
  status: MonthlyAttendanceDay['status'],
  duration?: string
): MonthlyAttendanceDay {
  return {
    date,
    dayOfWeek,
    status,
    attendanceRecord: duration ? { duration } : null,
  } as MonthlyAttendanceDay;
}
