'use client';

// React Query hooks for asset transfer (feat/asset-transfer).
import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { useApiClient } from '@/api/hooks/use-api-client';
import {
  getAssetTransfers,
  getOrganisationAssetTransfers,
  getUserAssetTransfers,
  setAssetOwnership,
  transferAsset,
} from '@/api/endpoints/assets';
import type { AssetOwnershipType, TransferAssetPayload } from '@/api/types/asset';
import { ASSETS_QUERY_KEY_PREFIX } from '@/api/hooks/use-assets';

/** Query key prefix for all transfer history queries. */
export const ASSET_TRANSFERS_QUERY_KEY_PREFIX = ['assets', 'transfers'] as const;

/**
 * Refreshes everything that shows who holds an asset after a transfer or ownership change:
 * the asset lists (organisation and "mine", which is the user's profile view of their assets),
 * the asset detail, vehicle assignment lists, the staff profile vehicle data, and transfer history.
 */
export function refreshAfterAssetTransfer(queryClient: QueryClient, assetUid?: number) {
  // Prefix match refreshes every assets query, including lists, detail and per-user lists.
  queryClient.invalidateQueries({ queryKey: ASSETS_QUERY_KEY_PREFIX });
  if (assetUid != null) {
    queryClient.invalidateQueries({ queryKey: [...ASSETS_QUERY_KEY_PREFIX, 'one', assetUid] });
  }
  // Staff profile and reports read user and target data, which can change when a fleet assignment is cleared.
  queryClient.invalidateQueries({ queryKey: ['users'] });
  queryClient.invalidateQueries({ queryKey: ['user'] });
  queryClient.invalidateQueries({ queryKey: ['reports'] });
}

/** Transfer history of one asset, for the asset detail. */
export function useAssetTransfers(assetUid: number | null | undefined, enabled = true) {
  const client = useApiClient();
  return useQuery({
    queryKey: [...ASSET_TRANSFERS_QUERY_KEY_PREFIX, 'asset', assetUid],
    queryFn: () => getAssetTransfers(client, Number(assetUid)),
    enabled: enabled && assetUid != null && assetUid > 0,
  });
}

/** Transfers to or from one user, for the user profile. */
export function useUserAssetTransfers(userUid: number | null | undefined, enabled = true) {
  const client = useApiClient();
  return useQuery({
    queryKey: [...ASSET_TRANSFERS_QUERY_KEY_PREFIX, 'user', userUid],
    queryFn: () => getUserAssetTransfers(client, Number(userUid)),
    enabled: enabled && userUid != null && userUid > 0,
  });
}

/** All transfers in the organisation, for the reports. Admin and owner only on the server. */
export function useOrganisationAssetTransfers(enabled = true) {
  const client = useApiClient();
  return useQuery({
    queryKey: [...ASSET_TRANSFERS_QUERY_KEY_PREFIX, 'organisation'],
    queryFn: () => getOrganisationAssetTransfers(client),
    enabled,
  });
}

/** Transfers an asset to another user, then refreshes lists, profile data and history. */
export function useTransferAssetMutation() {
  const client = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ uid, payload }: { uid: number; payload: TransferAssetPayload }) =>
      transferAsset(client, uid, payload),
    onSuccess: (_data, variables) => {
      refreshAfterAssetTransfer(queryClient, variables.uid);
    },
  });
}

/** Sets the ownership marker, then refreshes the asset lists and detail. */
export function useSetAssetOwnershipMutation() {
  const client = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ uid, ownershipType }: { uid: number; ownershipType: AssetOwnershipType }) =>
      setAssetOwnership(client, uid, ownershipType),
    onSuccess: (_data, variables) => {
      refreshAfterAssetTransfer(queryClient, variables.uid);
    },
  });
}
