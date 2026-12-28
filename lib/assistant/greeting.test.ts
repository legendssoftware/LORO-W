import { describe, expect, it } from 'vitest';
import { assistantFirstName, assistantTimeOfDay } from '@/lib/assistant/greeting';

describe('assistantTimeOfDay', () => {
  it('returns morning before noon, afternoon until 18:00, then evening', () => {
    expect(assistantTimeOfDay(new Date(2026, 11, 21, 8, 0))).toBe('morning');
    expect(assistantTimeOfDay(new Date(2026, 11, 21, 12, 0))).toBe('afternoon');
    expect(assistantTimeOfDay(new Date(2026, 11, 21, 17, 59))).toBe('afternoon');
    expect(assistantTimeOfDay(new Date(2026, 11, 21, 18, 0))).toBe('evening');
  });
});

describe('assistantFirstName', () => {
  it('returns the first token of a full name', () => {
    expect(assistantFirstName('Vitor Silva')).toBe('Vitor');
    expect(assistantFirstName('  Vitor  ')).toBe('Vitor');
  });

  it('returns null for missing or blank names', () => {
    expect(assistantFirstName(null)).toBeNull();
    expect(assistantFirstName('   ')).toBeNull();
  });
});
