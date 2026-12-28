// Pure helpers for asset transfer (feat/asset-transfer). Kept free of React so they can be unit tested.
import type { AssetOwnershipType, AssetRecord } from '@/api/types/asset';

/**
 * Only admin and owner may transfer assets or set the ownership marker.
 * This matches the server rule. Manager is deliberately not included.
 */
export function canTransferAssets(accessLevel: string | null | undefined): boolean {
  const level = typeof accessLevel === 'string' ? accessLevel.trim().toLowerCase() : '';
  return level === 'admin' || level === 'owner';
}

/** Normalises the ownership marker from the API. Anything unknown is treated as unclassified (null). */
export function normaliseOwnership(value: unknown): AssetOwnershipType {
  if (value === 'organisation' || value === 'user') return value;
  return null;
}

/** True only when the asset is explicitly marked as an organisational or company asset. */
export function isAssetTransferable(asset: Pick<AssetRecord, 'ownershipType'> | null | undefined): boolean {
  return normaliseOwnership(asset?.ownershipType) === 'organisation';
}

/**
 * Why the asset cannot be transferred, as a translation key suffix, or null when it can.
 * User-owned and unclassified assets are both blocked.
 */
export function transferBlockKey(
  asset: Pick<AssetRecord, 'ownershipType'> | null | undefined
): 'blockedUserOwned' | 'blockedUnclassified' | null {
  const ownership = normaliseOwnership(asset?.ownershipType);
  if (ownership === 'organisation') return null;
  if (ownership === 'user') return 'blockedUserOwned';
  return 'blockedUnclassified';
}

/** Reads the server's error message from an Axios-style error, falling back to a default. */
export function transferErrorMessage(error: unknown, fallback: string): string {
  const data = (error as { response?: { data?: { message?: unknown } } })?.response?.data;
  const message = data?.message;
  if (typeof message === 'string' && message.trim()) return message;
  if (Array.isArray(message) && typeof message[0] === 'string') return message[0];
  return fallback;
}
