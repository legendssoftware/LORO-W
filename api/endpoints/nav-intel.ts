import type { AxiosInstance } from 'axios';

export const NAV_INTEL_SECTIONS = [
  'claims',
  'approvals',
  'staff',
  'planning',
  'deliveries',
] as const;

export type NavIntelSection = (typeof NAV_INTEL_SECTIONS)[number];

export type NavIntelCounts = Record<NavIntelSection, number>;

export type MarkNavIntelReadBody = {
  section: NavIntelSection;
  entityKey: string;
};

export type MarkNavIntelReadResponse = {
  ok: boolean;
  section: NavIntelSection;
  entityKey: string;
  seenAt: string;
};

export async function getNavIntelCounts(
  client: AxiosInstance,
  opts?: { signal?: AbortSignal }
): Promise<NavIntelCounts> {
  const { data } = await client.get<NavIntelCounts>('/nav-intel/counts', {
    meta: { skipErrorToast: true },
    signal: opts?.signal,
  });
  return data;
}

export async function markNavIntelRead(
  client: AxiosInstance,
  body: MarkNavIntelReadBody
): Promise<MarkNavIntelReadResponse> {
  const { data } = await client.post<MarkNavIntelReadResponse>(
    '/nav-intel/read',
    body,
    { meta: { skipErrorToast: true } }
  );
  return data;
}

export function formatNavIntelBadge(count: number | undefined): string | null {
  if (count == null || count <= 0) return null;
  if (count > 99) return '99+';
  return String(count);
}
