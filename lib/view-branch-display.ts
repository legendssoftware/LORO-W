import type { BranchListItem } from '@/api/types/branch';
import { getBranchDisplayLabel } from '@/api/types/branch';
import type { ViewBranchRow } from '@/api/types/view';
import {
  getCountryFlag,
  normalizeBranchCountryCodeForGrouping,
} from '@/lib/utils/country-flags';

export type ViewBranchDisplay = {
  viewBranchId: string;
  label: string;
  flag: string;
  loroBranch: BranchListItem | null;
};

/**
 * Resolve a VieW branch id to a human label + country flag via LORO mapping.
 */
export function resolveViewBranchDisplay(
  viewBranchId: string,
  loroBranches: BranchListItem[],
  viewBranches?: ViewBranchRow[]
): ViewBranchDisplay {
  const loro =
    loroBranches.find((b) => b.viewBranchId === viewBranchId) ?? null;
  const viewMeta = viewBranches?.find((b) => b.id === viewBranchId);
  const label = loro
    ? getBranchDisplayLabel(loro)
    : viewMeta?.name?.trim() || viewBranchId;
  const flag = loro
    ? getCountryFlag(normalizeBranchCountryCodeForGrouping(loro)).flag
    : '🌍';
  return { viewBranchId, label, flag, loroBranch: loro };
}

export function buildViewBranchDisplayMap(
  viewBranchIds: Iterable<string>,
  loroBranches: BranchListItem[],
  viewBranches?: ViewBranchRow[]
): Map<string, ViewBranchDisplay> {
  const map = new Map<string, ViewBranchDisplay>();
  for (const id of viewBranchIds) {
    if (!id || map.has(id)) continue;
    map.set(id, resolveViewBranchDisplay(id, loroBranches, viewBranches));
  }
  return map;
}
