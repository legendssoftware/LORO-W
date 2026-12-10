import type { AxiosInstance } from 'axios';
import type {
  ApiEnvelope,
  CardDesign,
  DigitalCardView,
  OrganisationCardStyle,
  PublicLeadPayload,
} from '@/api/types/card-builder';

const root = '/card-builder';

export async function getMyCard(client: AxiosInstance): Promise<DigitalCardView> {
  const { data } = await client.get<ApiEnvelope<DigitalCardView>>(`${root}/me`);
  return data.data;
}

export async function listCards(client: AxiosInstance): Promise<DigitalCardView[]> {
  const { data } = await client.get<ApiEnvelope<DigitalCardView[]>>(root);
  return data.data;
}

export async function getCard(client: AxiosInstance, uid: number): Promise<DigitalCardView> {
  const { data } = await client.get<ApiEnvelope<DigitalCardView>>(`${root}/${uid}`);
  return data.data;
}

export async function saveCard(
  client: AxiosInstance,
  uid: number,
  body: Record<string, unknown>,
): Promise<DigitalCardView> {
  const { data } = await client.put<ApiEnvelope<DigitalCardView>>(`${root}/${uid}`, body);
  return data.data;
}

export async function createCard(client: AxiosInstance, name: string): Promise<DigitalCardView> {
  const { data } = await client.post<ApiEnvelope<DigitalCardView>>(root, { name });
  return data.data;
}

export async function publishCard(
  client: AxiosInstance,
  uid: number,
  isPublished: boolean,
): Promise<DigitalCardView> {
  const { data } = await client.patch<ApiEnvelope<DigitalCardView>>(`${root}/${uid}/publish`, { isPublished });
  return data.data;
}

export async function duplicateCard(client: AxiosInstance, uid: number): Promise<DigitalCardView> {
  const { data } = await client.post<ApiEnvelope<DigitalCardView>>(`${root}/${uid}/duplicate`);
  return data.data;
}

export async function deleteCard(client: AxiosInstance, uid: number): Promise<void> {
  await client.delete(`${root}/${uid}`);
}

export async function resetCardStyle(client: AxiosInstance, uid: number): Promise<DigitalCardView> {
  const { data } = await client.post<ApiEnvelope<DigitalCardView>>(`${root}/${uid}/reset-style`);
  return data.data;
}

export async function uploadCardAsset(
  client: AxiosInstance,
  uid: number,
  kind: 'profile' | 'company_logo' | 'background',
  file: File,
): Promise<DigitalCardView> {
  const body = new FormData();
  body.append('file', file);
  body.append('kind', kind);
  const { data } = await client.post<ApiEnvelope<DigitalCardView>>(`${root}/${uid}/assets`, body);
  return data.data;
}

export async function getCardStyle(client: AxiosInstance): Promise<OrganisationCardStyle> {
  const { data } = await client.get<ApiEnvelope<OrganisationCardStyle>>(`${root}/style`);
  return data.data;
}

export async function saveCardStyle(client: AxiosInstance, design: Partial<CardDesign>): Promise<OrganisationCardStyle> {
  const { data } = await client.put<ApiEnvelope<OrganisationCardStyle>>(`${root}/style`, design);
  return data.data;
}

export function publicCardUrl(slug: string): string {
  const base = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4400';
  return `${base.replace(/\/$/, '')}/card-builder/public/${slug}`;
}

export async function fetchPublicCard(slug: string): Promise<DigitalCardView> {
  const response = await fetch(publicCardUrl(slug), { cache: 'no-store' });
  if (response.status === 404) {
    throw new Error('missing');
  }
  if (!response.ok) {
    throw new Error('failed');
  }
  const body = (await response.json()) as ApiEnvelope<DigitalCardView>;
  return body.data;
}

export async function submitPublicLead(slug: string, payload: PublicLeadPayload): Promise<void> {
  const response = await fetch(`${publicCardUrl(slug)}/leads`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { message?: string } | null;
    throw new Error(body?.message || 'Could not share your details');
  }
}

export function publicVcardUrl(slug: string): string {
  return `${publicCardUrl(slug)}/vcard`;
}

export function publicQrUrl(slug: string): string {
  return `${publicCardUrl(slug)}/qr`;
}
