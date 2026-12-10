import type { AxiosInstance } from 'axios';

export interface LibraryDocument {
  uid?: number;
  ref?: string;
  title?: string;
  fileType?: string;
  mimeType?: string;
  /** Size in bytes. */
  fileSize?: number;
  url?: string;
  source?: 'library' | 'bucket';
  /** Bucket object path; only set for `source: 'bucket'`. */
  objectPath?: string;
  createdAt?: string;
  owner?: { uid?: number; name?: string };
}

export async function listDocuments(client: AxiosInstance): Promise<LibraryDocument[]> {
  const { data } = await client.get<{ docs?: LibraryDocument[]; data?: LibraryDocument[] } | LibraryDocument[]>('/docs');
  if (Array.isArray(data)) return data;
  if (Array.isArray(data.docs)) return data.docs;
  return data.data ?? [];
}

export async function createDocumentRecord(
  client: AxiosInstance,
  payload: { title: string; fileType: string; url: string; owner?: { uid: number }; branch?: { uid: number } }
): Promise<{ message?: string }> {
  const { data } = await client.post('/docs', payload);
  return data;
}

/**
 * Delete a document from the bucket. Library rows also lose their database record;
 * bucket-only files are removed by object path.
 */
export async function deleteDocument(client: AxiosInstance, doc: LibraryDocument): Promise<{ message?: string }> {
  if (doc.source !== 'bucket' && typeof doc.uid === 'number') {
    const { data } = await client.post(`/docs/remove/${doc.uid}`);
    return data;
  }
  if (doc.objectPath) {
    const { data } = await client.post('/docs/remove-object', { path: doc.objectPath });
    return data;
  }
  throw new Error('This document cannot be deleted');
}

export function documentDownloadPath(ref: string | number): string {
  return `/docs/download/${ref}`;
}
