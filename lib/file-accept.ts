export type FileRejectReason = 'type' | 'size';

export interface RejectedFile {
  file: File;
  reason: FileRejectReason;
}

export interface FilterFilesOptions {
  /** Same syntax as `<input accept>`: ".pdf", "image/*", "application/pdf". */
  accept?: string;
  maxBytes?: number;
  multiple?: boolean;
}

/** True when a file satisfies an `<input accept>` style list. Empty/absent accepts everything. */
export function matchesAccept(file: Pick<File, 'name' | 'type'>, accept?: string): boolean {
  const tokens = (accept ?? '')
    .split(',')
    .map((token) => token.trim().toLowerCase())
    .filter(Boolean);
  if (tokens.length === 0) return true;
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return tokens.some((token) => {
    if (token.startsWith('.')) return name.endsWith(token);
    if (token.endsWith('/*')) return type.startsWith(token.slice(0, -1));
    return type === token;
  });
}

/** Splits dropped files into accepted and rejected (type, size); trims to one when not `multiple`. */
export function filterFiles(
  files: readonly File[],
  { accept, maxBytes, multiple = false }: FilterFilesOptions,
): { accepted: File[]; rejected: RejectedFile[] } {
  const accepted: File[] = [];
  const rejected: RejectedFile[] = [];
  for (const file of files) {
    if (!matchesAccept(file, accept)) {
      rejected.push({ file, reason: 'type' });
      continue;
    }
    if (maxBytes != null && file.size > maxBytes) {
      rejected.push({ file, reason: 'size' });
      continue;
    }
    accepted.push(file);
  }
  return { accepted: multiple ? accepted : accepted.slice(0, 1), rejected };
}
