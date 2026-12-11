import type { AxiosInstance } from 'axios';

/** Response from POST /docs/upload (spread storage result + message). */
export interface DocsUploadResponse {
  message: string;
  fileName: string;
  publicUrl?: string;
  url?: string;
  metadata?: Record<string, unknown>;
  docId?: number;
  originalSize?: number;
  optimizedSize?: number;
  compressionRatio?: number;
}

/**
 * Upload a single file (e.g. logo image). Uses multipart field name `file`.
 * Omit `type` for mixed visit media so the server does not reject HEIC/WebP as "not an image".
 */
export async function uploadDocFile(
  client: AxiosInstance,
  file: File,
  type?: 'image' | string
): Promise<DocsUploadResponse> {
  const form = new FormData();
  form.append('file', file);
  const { data } = await client.post<DocsUploadResponse>('/docs/upload', form, {
    params: type ? { type } : undefined,
    timeout: 60_000,
    meta: { skipErrorToast: true },
  });
  return data;
}

/**
 * Upload a visit image or document via POST /docs/upload and return the public URL.
 */
export type StaffDoc = {
  uid: number;
  title?: string | null;
  url?: string | null;
  mimeType?: string | null;
  docType?: string | null;
  metadata?: Record<string, unknown> | null;
  createdAt?: string | null;
};

export type UpdateStaffDocBody = {
  title?: string;
  ownerClerkUserId?: string;
  docType?: string;
  metadata?: Record<string, unknown>;
};

/** Documents owned by a user. `ref` may be a numeric uid or a Clerk user id. */
export async function getUserDocs(client: AxiosInstance, ref: string): Promise<StaffDoc[]> {
  const { data } = await client.get<{ docs?: StaffDoc[] | null }>(`/docs/user/${encodeURIComponent(ref)}`, {
    meta: { skipErrorToast: true },
  });
  return Array.isArray(data?.docs) ? data.docs : [];
}

/** Link an uploaded file to an employee and set its personal-document type. */
export async function updateDoc(
  client: AxiosInstance,
  ref: number,
  body: UpdateStaffDocBody,
): Promise<{ message: string }> {
  const { data } = await client.patch<{ message: string }>(`/docs/${ref}`, body, {
    meta: { skipErrorToast: true },
  });
  return data;
}

/** Remove a document record and its stored file. */
export async function removeDoc(
  client: AxiosInstance,
  ref: number,
): Promise<{ message: string }> {
  const { data } = await client.post<{ message: string }>(`/docs/remove/${ref}`, undefined, {
    meta: { skipErrorToast: true },
  });
  return data;
}

export async function uploadVisitFile(
  client: AxiosInstance,
  file: File
): Promise<string> {
  const data = await uploadDocFile(client, file);
  const url = data.publicUrl ?? data.url;
  if (typeof url !== 'string' || !url.trim()) {
    throw new Error('Upload succeeded but no URL was returned');
  }
  return url;
}
