import { describe, expect, it } from 'vitest';
import { filterGlyph, knownCountryFlag, labelWithoutLeadingFlag } from './filter-glyphs';

const WORKFORCE = [
  '__none__',
  'client',
  'driver',
  'external_sales',
  'general_worker',
  'internal_sales',
  'internal_employee',
  'field_employee',
  'management',
  'support_admin',
  'security',
  'maintenance',
  'event_planner',
  'marketing',
  'hr',
  'finance',
  'accounting',
  'legal',
  'operations',
  'it',
  'development',
  'design',
];

const IOT_TYPES = [
  'door_sensor',
  'camera',
  'sensor',
  'actuator',
  'controller',
  'gateway',
  'rfid',
  'nfc',
  'barcode',
  'beacon',
  'other',
];

const ACTIVITY = ['all', 'physical', 'telephone', 'whatsapp', 'email', 'landline'];

function uniqueIcons(values: string[], kind: Parameters<typeof filterGlyph>[1]): boolean {
  const icons = values.map((value) => filterGlyph(value, kind).Icon);
  return new Set(icons).size === icons.length;
}

describe('filterGlyph', () => {
  it('uses a different icon for each workforce type', () => {
    expect(uniqueIcons(WORKFORCE, 'workforce')).toBe(true);
  });

  it('uses a different icon for each device type and status', () => {
    expect(uniqueIcons(IOT_TYPES, 'iot-type')).toBe(true);
    expect(uniqueIcons(['online', 'offline', 'maintenance', 'disconnected'], 'iot-status')).toBe(true);
  });

  it('uses a different icon for each activity channel', () => {
    expect(uniqueIcons(ACTIVITY, 'activity')).toBe(true);
  });

  it('uses a different icon for delivery and project statuses', () => {
    expect(uniqueIcons(['assigned', 'in_progress', 'recorded', 'cancelled'], 'delivery')).toBe(true);
    expect(
      uniqueIcons(['planning', 'in_progress', 'on_hold', 'completed', 'cancelled'], 'project')
    ).toBe(true);
  });

  it('colors approval types in one group differently', () => {
    const leave = filterGlyph('leave_request', 'approval');
    const expense = filterGlyph('expense_claim', 'approval');
    expect(leave.Icon).toBe(expense.Icon);
    expect(leave.className).not.toBe(expense.className);
  });
});

describe('knownCountryFlag', () => {
  it('returns a flag for a known country and nothing for a province', () => {
    expect(knownCountryFlag('South Africa')).toBe('🇿🇦');
    expect(knownCountryFlag('sa')).toBe('🇿🇦');
    expect(knownCountryFlag('Gauteng')).toBeNull();
    expect(knownCountryFlag('')).toBeNull();
  });

  it('strips a leading flag from a label', () => {
    expect(labelWithoutLeadingFlag('🇿🇦 South Africa', '🇿🇦')).toBe('South Africa');
    expect(labelWithoutLeadingFlag('All countries', null)).toBe('All countries');
  });
});
