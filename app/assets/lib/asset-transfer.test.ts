// Unit tests for the asset transfer helpers (feat/asset-transfer).
import { describe, expect, it } from 'vitest';
import {
  canTransferAssets,
  isAssetTransferable,
  normaliseOwnership,
  transferBlockKey,
  transferErrorMessage,
} from './asset-transfer';

describe('canTransferAssets', () => {
  it('allows admin and owner only', () => {
    expect(canTransferAssets('admin')).toBe(true);
    expect(canTransferAssets(' Owner ')).toBe(true);
    // Manager can manage assets but cannot transfer them, matching the server.
    expect(canTransferAssets('manager')).toBe(false);
    expect(canTransferAssets('user')).toBe(false);
    expect(canTransferAssets(undefined)).toBe(false);
  });
});

describe('ownership and blocked state', () => {
  it('treats only organisation as transferable', () => {
    expect(isAssetTransferable({ ownershipType: 'organisation' })).toBe(true);
    expect(isAssetTransferable({ ownershipType: 'user' })).toBe(false);
    expect(isAssetTransferable({ ownershipType: null })).toBe(false);
    expect(isAssetTransferable({})).toBe(false);
  });

  it('reports the blocked reason for user-owned and unclassified assets', () => {
    expect(transferBlockKey({ ownershipType: 'organisation' })).toBeNull();
    expect(transferBlockKey({ ownershipType: 'user' })).toBe('blockedUserOwned');
    expect(transferBlockKey({ ownershipType: null })).toBe('blockedUnclassified');
    expect(transferBlockKey(null)).toBe('blockedUnclassified');
  });

  it('normalises unknown values to unclassified', () => {
    expect(normaliseOwnership('company')).toBeNull();
    expect(normaliseOwnership('user')).toBe('user');
  });
});

describe('transferErrorMessage', () => {
  it('prefers the server message', () => {
    expect(
      transferErrorMessage({ response: { data: { message: 'This asset is owned by one user and cannot be transferred' } } }, 'x')
    ).toBe('This asset is owned by one user and cannot be transferred');
    expect(transferErrorMessage(new Error('boom'), 'fallback')).toBe('fallback');
  });
});
