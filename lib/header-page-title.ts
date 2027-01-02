/**
 * Nav catalog key for the current app path. Nested routes keep the first segment
 * when the full path is not a sidebar label (`/staff/users/1` → `staff`).
 */
export function headerNavKey(pathname: string | null): string {
  if (!pathname || pathname === '/') return 'dashboard';
  const trimmed = pathname.replace(/\/+$/, '');
  const withoutSlash = trimmed.replace(/^\//, '');
  if (!withoutSlash) return 'dashboard';
  return withoutSlash;
}

export function headerNavFallbackKey(pathname: string | null): string {
  const key = headerNavKey(pathname);
  const first = key.split('/')[0];
  return first || 'dashboard';
}
