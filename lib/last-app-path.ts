import { safeReturnPath } from '@/lib/safe-return-path';

const LAST_APP_PATH_KEY = 'loro:last-app-path';

function isSkippablePath(path: string): boolean {
  const normalized = path.replace(/\/$/, '') || '/';
  return (
    normalized === '/' ||
    normalized.startsWith('/sign-in') ||
    normalized.startsWith('/sign-up')
  );
}

/** Remember the in-app page so a later visit to `/` can return there. */
export function rememberLastAppPath(path: string): void {
  if (typeof window === 'undefined') return;
  const safe = safeReturnPath(path);
  if (!safe || isSkippablePath(safe)) return;
  try {
    sessionStorage.setItem(LAST_APP_PATH_KEY, safe);
  } catch {
    // Private mode can reject sessionStorage writes.
  }
}

/** Last in-app path, or null when nothing safe was stored. */
export function readLastAppPath(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(LAST_APP_PATH_KEY);
    const safe = safeReturnPath(raw);
    if (!safe || isSkippablePath(safe)) return null;
    return safe;
  } catch {
    return null;
  }
}
