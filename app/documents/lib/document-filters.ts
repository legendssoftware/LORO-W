import type { LibraryDocument } from '@/api/endpoints/documents-library';

export const DOCUMENT_KINDS = ['image', 'pdf', 'word', 'spreadsheet', 'other'] as const;
export type DocumentKind = (typeof DOCUMENT_KINDS)[number];

export const DOCUMENT_SIZE_BUCKETS = ['small', 'medium', 'large', 'xlarge'] as const;
export type DocumentSizeBucket = (typeof DOCUMENT_SIZE_BUCKETS)[number];

const KB = 1024;
const MB = KB * 1024;

const SPREADSHEET_EXTENSIONS = new Set(['xls', 'xlsx', 'csv', 'ods']);
const WORD_EXTENSIONS = new Set(['doc', 'docx', 'odt', 'rtf']);
const IMAGE_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'gif', 'webp', 'heic', 'heif', 'bmp', 'svg', 'avif']);

function extensionFrom(value: string | undefined): string {
  const name = (value ?? '').split('?')[0]?.split('/').pop() ?? '';
  const dot = name.lastIndexOf('.');
  return dot === -1 ? '' : name.slice(dot + 1).toLowerCase();
}

function extensionOf(doc: LibraryDocument): string {
  return extensionFrom(doc.title) || extensionFrom(doc.url);
}

/** Coarse document kind from MIME type, falling back to the file extension. */
export function documentKind(doc: LibraryDocument): DocumentKind {
  const mime = (doc.mimeType || '').toLowerCase();
  const ext = extensionOf(doc);
  if (mime.startsWith('image/') || doc.fileType === 'image' || IMAGE_EXTENSIONS.has(ext)) return 'image';
  if (mime === 'application/pdf' || ext === 'pdf') return 'pdf';
  if (mime.includes('spreadsheet') || mime.includes('excel') || mime === 'text/csv' || SPREADSHEET_EXTENSIONS.has(ext)) {
    return 'spreadsheet';
  }
  if (mime.includes('word') || mime.includes('opendocument.text') || WORD_EXTENSIONS.has(ext)) return 'word';
  return 'other';
}

/** Size bucket for filtering; undefined when the size is unknown. */
export function documentSizeBucket(bytes: number | undefined): DocumentSizeBucket | undefined {
  if (typeof bytes !== 'number' || bytes <= 0) return undefined;
  if (bytes < 100 * KB) return 'small';
  if (bytes < MB) return 'medium';
  if (bytes < 5 * MB) return 'large';
  return 'xlarge';
}

/** Human-readable size, e.g. "1.2 MB". */
export function formatFileSize(bytes: number | undefined): string | null {
  if (typeof bytes !== 'number' || bytes <= 0) return null;
  if (bytes < KB) return `${bytes} B`;
  if (bytes < MB) return `${(bytes / KB).toFixed(bytes < 10 * KB ? 1 : 0)} KB`;
  return `${(bytes / MB).toFixed(1)} MB`;
}

/** Browsers render these image types inline; HEIC/HEIF usually cannot be shown. */
export function canPreviewImage(doc: LibraryDocument): boolean {
  if (documentKind(doc) !== 'image') return false;
  const mime = (doc.mimeType || '').toLowerCase();
  const ext = extensionOf(doc);
  return !mime.includes('heic') && !mime.includes('heif') && ext !== 'heic' && ext !== 'heif';
}
