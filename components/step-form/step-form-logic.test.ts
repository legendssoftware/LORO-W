import { describe, expect, it } from 'vitest';
import {
  canJumpToStep,
  clampStep,
  collectErrorPaths,
  findFirstErrorStep,
  getErrorSteps,
  type StepDefinition,
} from './step-form-logic';

const steps: StepDefinition[] = [
  { id: 'account', label: 'Account', fields: ['name', 'email'] },
  { id: 'access', label: 'Access', fields: ['role'] },
  { id: 'profile', label: 'Profile', fields: ['profile'] },
  { id: 'review', label: 'Review' },
];

describe('clampStep', () => {
  it('keeps the step inside the range', () => {
    expect(clampStep(-1, 4)).toBe(0);
    expect(clampStep(9, 4)).toBe(3);
    expect(clampStep(2, 4)).toBe(2);
    expect(clampStep(3, 0)).toBe(0);
  });
});

describe('canJumpToStep', () => {
  it('blocks create-mode jumps past the furthest validated step', () => {
    expect(canJumpToStep({ mode: 'create', target: 2, maxVisited: 1, total: 4 })).toBe(false);
    expect(canJumpToStep({ mode: 'create', target: 1, maxVisited: 1, total: 4 })).toBe(true);
    expect(canJumpToStep({ mode: 'create', target: 0, maxVisited: 3, total: 4 })).toBe(true);
  });

  it('allows any step in edit mode', () => {
    expect(canJumpToStep({ mode: 'edit', target: 3, maxVisited: 0, total: 4 })).toBe(true);
  });

  it('rejects out-of-range targets', () => {
    expect(canJumpToStep({ mode: 'edit', target: 4, maxVisited: 0, total: 4 })).toBe(false);
    expect(canJumpToStep({ mode: 'edit', target: -1, maxVisited: 0, total: 4 })).toBe(false);
  });
});

describe('collectErrorPaths', () => {
  it('flattens nested react-hook-form errors and ignores refs', () => {
    const errors = {
      email: { type: 'invalid_string', message: 'Invalid email', ref: { name: 'email' } },
      profile: { idNumber: { type: 'too_small', message: 'Required' } },
    };
    expect(collectErrorPaths(errors).sort()).toEqual(['email', 'profile.idNumber']);
  });

  it('returns nothing for empty errors', () => {
    expect(collectErrorPaths({})).toEqual([]);
    expect(collectErrorPaths(undefined)).toEqual([]);
  });
});

describe('error step lookup', () => {
  it('maps errored fields (including nested paths) to their steps', () => {
    expect(getErrorSteps(steps, ['profile.idNumber', 'email'])).toEqual([0, 2]);
  });

  it('jumps to the first errored step after a failed submit', () => {
    expect(findFirstErrorStep(steps, ['role', 'profile.address'])).toBe(1);
  });

  it('does not treat prefix-similar names as matches', () => {
    expect(findFirstErrorStep(steps, ['roleName'])).toBe(-1);
  });
});
