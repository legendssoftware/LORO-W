import { describe, expect, it } from 'vitest';
import { staffUserSettingsHref, staffUserViewHref } from './staff-user-routes';

describe('staff-user-routes', () => {
  it('builds the profile and settings paths', () => {
    expect(staffUserViewHref(42)).toBe('/staff/users/42');
    expect(staffUserSettingsHref('42')).toBe('/staff/users/42/settings');
  });

  it('encodes refs that are not plain numbers', () => {
    expect(staffUserViewHref('user_2a b')).toBe('/staff/users/user_2a%20b');
  });
});
